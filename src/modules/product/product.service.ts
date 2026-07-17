import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { S3Service } from 'src/common/service';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import type { HUserDocument } from 'src/common/model';
import type { IFile, Ipaginate, IProduct } from 'src/common/interfaces';
import { toObjectId } from 'src/common/utils/objectId';
import { randomUUID } from 'node:crypto';
import { generateSlug } from 'src/common/utils';
import { PaginateDto } from 'src/common/dto';

@Injectable()
export class ProductService {
  constructor(
    private readonly s3Service:S3Service,
    private readonly categoryRepository:CategoryRepository,
    private readonly brandRepository:BrandRepository,
    private readonly productRepository:ProductRepository,
  ){
  }
  async create(
     {brandId,categoryId,description,name,originalPrice,salePrice,stock,discountPercent=0}: CreateProductDto ,
     user:HUserDocument,
     files:{image:IFile[],gallary?:IFile[]}):Promise<IProduct> {
      brandId = toObjectId(brandId as unknown as string);
      categoryId = toObjectId(categoryId as unknown as string);
      const category = await this.categoryRepository.findOne({filter:{_id:categoryId,paranoid:false}})
      if (!category) {
        throw new NotFoundException("Category not Exist")
      }

      const brand = await this.brandRepository.findOne({filter:{_id:brandId,paranoid:false}})
      if (!brand) {
        throw new NotFoundException("brand not Exist")
      }

      const finalPrice:number = Number((salePrice - (salePrice*(discountPercent/100))).toFixed(2))  //Number()علشان لو فيه كسور
      const productId:string = randomUUID().slice(0,6)
      const image = await this.s3Service.uploadAsset({file:files.image[0],path:`Products/${productId}`})
      let gallery!:string[]
      if (files.gallary?.length) {
        gallery = await this.s3Service.uploadAssets({files:files.gallary,path:`Products/${productId}/gallery` })
      }
      const product = await this.productRepository.createOne({
        data:{
          brandId,categoryId,description,name,
          originalPrice,salePrice,stock,discountPercent,
          productId,image,gallery,createdBy:user._id,finalPrice
        }
      })

      if (!product) {
        await this.s3Service.deleteFolderByPrefix({prefix:`Products/${productId}`})
        throw new BadRequestException("Fail to create this product")
      }

    return product.toJSON();
  }
  
  private async deleteAttachments(gallary:string[]=[],image?:string | undefined){
     let Keys:{Key: string}[] = []
     if (image) {  
       Keys.push({Key:image})
     }
     if (gallary.length) {
       Keys.push(...gallary.map(ele=>{return {Key:ele}}))
     }
     await this.s3Service.deleteAssets({Keys})
  }

  async update(
    {productId}:UpdateProductParamsDto,
    {removeGallery=[],brandId,categoryId,description,name,originalPrice,salePrice,stock,discountPercent}: UpdateProductDto ,
    user:HUserDocument,
    files?:{image?:IFile[],gallary?:IFile[]}):Promise<IProduct> {

    const product = await this.productRepository.findOne({filter:{_id:productId}})
    if (!product) {
      throw new NotFoundException("product not Exist")
    }
    if(brandId){
      const brand = await this.brandRepository.findOne({filter:{_id:brandId,paranoid:false}})
      if (!brand) { throw new NotFoundException("brand not Exist") }
    }

    if(categoryId){
      const category = await this.categoryRepository.findOne({filter:{_id:categoryId,paranoid:false}})
      if (!category) { throw new NotFoundException("Category not Exist") }
    }
    let finalPrice:number = product.finalPrice
    if (originalPrice || discountPercent || salePrice ) {
      originalPrice??=product.originalPrice
      discountPercent??=product.discountPercent
      salePrice??=product.salePrice
      if (salePrice < originalPrice) {
        throw new BadRequestException("sale price cannot be lower than original price")
      }
      finalPrice = Number((salePrice - (salePrice*(discountPercent/100))).toFixed(2))
    }
    
    let image:string = product.image;
    if (files?.image?.length) {
      image = await this.s3Service.uploadAsset({file:files.image[0],path:`Products/${product.productId}`});
    }

    let gallery:string[] = product.gallery || []
    if (files?.gallary?.length) {
      gallery = await this.s3Service.uploadAssets({files:files.gallary,path:`Products/${product.productId}/gallery` })
    }

    const uProduct = await this.productRepository.findOneAndUpdate({
      filter:{_id:productId},
      update:[
        {
          $set:{
            ...(name?{name,slug:generateSlug(name)}:{}),
            ...(description ? {description} : {}),
            ...(brandId ? {brandId} : {}),
            ...(categoryId ? {categoryId} : {}),
            ...(stock ? {stock} : {}),
            originalPrice,
            salePrice,
            discountPercent,
            finalPrice,
            image,
            gallery:{
              $setUnion:[
                {
                  $setDifference:["$gallery",removeGallery]
                },
                gallery
              ]
            },
            updatedBy:user._id,
          }
        }
      ]
    })

    if (!uProduct) {
      await this.deleteAttachments(gallery,files?.image?.length ? image :undefined)
      throw new BadRequestException("Fail to update this product")
    }
    
    await this.deleteAttachments(removeGallery,files?.image?.length ? image :undefined)

    return uProduct.toJSON();
  }

  async findAll({page,size,search}:PaginateDto):Promise<Ipaginate<IProduct>> {
    const result = await this.productRepository.paginate({
      page,size,
      filter:{
        ...(search?{
          $or:[
            {name:{$regex:search,options:"i"}},
            {slug:{$regex:search,options:"i"}},
            {description:{$regex:search,options:"i"}},
          ]
        }:{})
      }
    })
    return result;
  }

  findOne(id: number) {
    return `This action returns a #${id} product`;
  }

  remove(id: number) {
    return `This action removes a #${id} product`;
  }
}




    // if (!uProduct) {
    //   let Keys:{Key: string}[] = []
    //   if (files?.image?.length) {  //عايز اتخلص من القديمه - صوره جديده بتترفع
    //     Keys.push({Key:image})
    //   }
    //   if (files?.gallary?.length) {
    //     Keys.push(...gallery.map(ele=>{return {Key:ele}}))
    //   }
    //   await this.s3Service.deleteAssets({Keys})
    //   throw new BadRequestException("Fail to update this product")
    // }

    // let Keys:{Key: string}[] = []
    //  if (files?.image?.length) {  
    //    Keys.push({Key:product.image})  //old image
    //  }
    //  if (removeGallery.length) {
    //    Keys.push(...removeGallery.map(ele=>{return {Key:ele}}))
    //  }
    //  await this.s3Service.deleteAssets({Keys})
    // return uProduct.toJSON();