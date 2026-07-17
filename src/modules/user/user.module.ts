import { preAuthMiddleware } from './../../common/middleware/authentication.middleware';
import {  MiddlewareConsumer, Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { S3Service } from 'src/common/service';

@Module({
  imports: [],
  exports: [],
  controllers: [UserController],
  providers: [UserService,S3Service],
})
export class userModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(preAuthMiddleware)
      .forRoutes(UserController);
  }
}


// .apply(preAuthMiddleware(tokenTypeEnum.Access),AuthenticationMiddleware)


  // imports: [AuthenticationModule],
  //   imports: [SharedAuthenicationModule],




  //   imports: [MulterModule.register({
  //   storage:diskStorage({
  //     destination(req:Request, file:Express.Multer.File, callback:Function) {
  //       return callback(null,`./uploads`)
  //     },
  //     filename(req:Request, file:Express.Multer.File, callback:Function) {
  //       const uniqueFileName = randomUUID()+"_"+file.originalname;
  //       callback(null,uniqueFileName)
  //     },
  //   }),
  //   fileFilter(req:Request, file:Express.Multer.File, callback:Function){
  //     if (!['image/jpeg'].includes(file.mimetype)) {
  //       return callback(new BadRequestException("Invalid File format"))
  //     }
  //     return callback(null,true)
  //   },
  //   limits:{fileSize:2*1024*1024}//2 mega
  // })]