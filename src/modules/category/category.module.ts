import { Module } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CategoryController } from './category.controller';
import { BrandModel, CategoryModel } from 'src/common/model';
import { BrandRepository, CategoryRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';

@Module({
  imports:[CategoryModel,BrandModel],
  controllers: [CategoryController],
  providers: [CategoryService,CategoryRepository,BrandRepository,S3Service],
})
export class CategoryModule {}
