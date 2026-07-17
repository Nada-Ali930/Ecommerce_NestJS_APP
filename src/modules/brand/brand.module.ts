import { Module } from '@nestjs/common';
import { BrandService } from './brand.service';
import { BrandController } from './brand.controller';
import { BrandModel } from 'src/common/model';
import { BrandRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';

@Module({
  imports:[BrandModel],
  controllers: [BrandController],
  providers: [BrandService, BrandRepository , S3Service],
})
export class BrandModule {}
