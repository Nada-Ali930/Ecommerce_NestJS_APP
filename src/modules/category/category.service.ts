import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto, UpdateCategoryParamsDto } from './dto/update-category.dto';
import { S3Service } from 'src/common/service';
import {  BrandRepository, CategoryRepository } from 'src/common/repository';
import { HUserDocument } from 'src/common/model';
import { ICategory, IFile } from 'src/common/interfaces';
import { toObjectId } from 'src/common/utils/objectId';
import { generateSlug } from 'src/common/utils';

@Injectable()
export class CategoryService {
  constructor(
      private readonly s3Service:S3Service,
      private readonly categoryRepository:CategoryRepository,
      private readonly brandRepository:BrandRepository,
  ){
  }
 
  async create({name,brandIds = []}: CreateCategoryDto,user:HUserDocument,file:IFile):Promise<ICategory>{
      brandIds = brandIds.map((ele)=>{return toObjectId(ele as string)})
      const checkDuplicated = await this.categoryRepository.findOne({filter:{name,paranoid:false}})
      if (checkDuplicated) {
        throw new ConflictException("Category Already Exist")
      }
      if (brandIds?.length != (await this.brandRepository.find({filter:{_id:{$in:brandIds}}})).length) {
        throw new NotFoundException("Missing some or all  of mentioned brands")
      }
      const image = await this.s3Service.uploadAsset({file,path:`Categories`})
      const Category = await this.categoryRepository.createOne({data:{
        name,
        image,
        brandIds,
        createdBy:user._id
      }})
      if(!Category){
        await this.s3Service.deleteAsset({Key:image})
        throw new BadRequestException("Fail to create this Category instance")
      }
      return Category.toJSON()
    }
  
  async update({categoryId}: UpdateCategoryParamsDto, {name,brandIds=[],removeBrandIds=[]}: UpdateCategoryDto,user:HUserDocument,file?:IFile):Promise<ICategory> {
    categoryId = toObjectId(categoryId as string)
    brandIds = brandIds.map((ele)=>{return toObjectId(ele as string)})
    if (name) {
      const checkDuplicated = await this.categoryRepository.findOne({filter:{name,_id:{$ne:categoryId},paranoid:false}}) //ignore نهسى
      if (checkDuplicated) {
        throw new ConflictException("Category Already Exist")
      }
    }
    if (brandIds?.length != (await this.brandRepository.find({filter:{_id:{$in:brandIds}}})).length) {
      throw new NotFoundException("Missing some or all  of mentioned brands")
    }
    let image!:string
    if(file){
      image = await this.s3Service.uploadAsset({file,path:`Categories`})
    }
    const category = await this.categoryRepository.findOneAndUpdate({
      filter:{_id:categoryId},
        update:[{
          $set:{
            updatedBy:user._id,
            ...(name?{name,slug:generateSlug(name)}:{}),
            ...(file?{image}:{}),
            brandIds:{
               $setUnion:[
                {
                  $setDifference:[
                    "$brandIds",
                     removeBrandIds.map(ele=>toObjectId(ele))
                  ]
                },
                brandIds
               ]
            }
          }
        }],
      options:{new:false}
    })
    if(!category){
      await this.s3Service.deleteAsset({Key:image})
      throw new BadRequestException("Fail to update")
    }
    await this.s3Service.deleteAsset({Key:category.image})
    category.image = image
    return category.toJSON();
  }



  findAll() {
    return `This action returns all category`;
  }

  findOne(id: number) {
    return `This action returns a #${id} category`;
  }

  remove(id: number) {
    return `This action removes a #${id} category`;
  }
}
