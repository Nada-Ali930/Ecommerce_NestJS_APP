import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, UploadedFiles, Query } from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { Auth, User } from 'src/common/decorator';
import { RoleEnum } from 'src/common/enum';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { cloudMulter, fileFieldValidation } from 'src/common/utils';
import type{ HUserDocument } from 'src/common/model';
import type{ IFile, Ipaginate, IProduct } from 'src/common/interfaces';
import { PaginateDto } from 'src/common/dto';
import { CustomCacheInterceptor } from 'src/common/interceptor';

@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @UseInterceptors(
    FileFieldsInterceptor([{name:"image",maxCount:1},{name:"gallary",maxCount:3}],cloudMulter({validation:fileFieldValidation.image}))
  )
  @Auth([RoleEnum.Admin])
  @Post()
  async create(
    @Body() createProductDto: CreateProductDto,
    @User()user:HUserDocument,
    @UploadedFiles() files:{image:IFile[],gallary?:IFile[]}
  ) {
     return await this.productService.create(createProductDto,user,files);
  }
  
  @UseInterceptors(
    FileFieldsInterceptor([{name:"image",maxCount:1},{name:"gallary",maxCount:3}],cloudMulter({validation:fileFieldValidation.image}))
  )
  @Auth([RoleEnum.Admin])
  @Patch(':productId')
  async update(
    @Param() params : UpdateProductParamsDto ,
    @Body() updateProductDto: UpdateProductDto,
    @User()user:HUserDocument,
    @UploadedFiles() files?:{image?:IFile[],gallary?:IFile[]}
  ) {
    return await this.productService.update(params, updateProductDto , user,files);
  }


  @UseInterceptors(CustomCacheInterceptor)
  @Get()
  async findAll(@Query() query:PaginateDto):Promise<Ipaginate<IProduct>>{
    return await this.productService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productService.findOne(+id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productService.remove(+id);
  }
}
