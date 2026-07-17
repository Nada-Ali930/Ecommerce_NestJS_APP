import { Module } from '@nestjs/common';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { BrandModel, CategoryModel, ProductModel } from 'src/common/model';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';

@Module({
  imports:[ProductModel,CategoryModel,BrandModel],
  exports:[],
  controllers: [ProductController],
  providers: [ProductService,CategoryRepository,BrandRepository,ProductRepository,S3Service]
})
export class ProductModule {}