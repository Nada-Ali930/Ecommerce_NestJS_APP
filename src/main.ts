import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { PORT } from './config';
import { ValidationPipe } from '@nestjs/common';
import { defaultLanguage } from './common/middleware';
import { LanguageInterceptor, TransformInterceptor, WatchInterceptor } from './common/interceptor';
import * as express from 'express'
import { resolve } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors()

  app.use("/uploads",express.static(resolve(`./uploads`)))
  
  // app.use(defaultLanguage)
  app.useGlobalInterceptors(new WatchInterceptor(), new LanguageInterceptor(),new TransformInterceptor())
  app.useGlobalPipes( new ValidationPipe({
        stopAtFirstError:true,
        whitelist:true,
        forbidNonWhitelisted:true,
    }))
  await app.listen(PORT,()=>{
    console.log(`Server is running in port ${PORT} 🚀`);  
  });
}
bootstrap();


