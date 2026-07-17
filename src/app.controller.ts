import { S3Service } from './common/service/s3.service';
import { Controller, Get, Inject, Post, Req, Res, UseInterceptors } from '@nestjs/common';
import { AppService } from './app.service';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
import type { Request, Response } from 'express';
import { Cache, CACHE_MANAGER, CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { ttl } from './common/decorator';
import { CustomCacheInterceptor } from './common/interceptor';
const s3WriteStream = promisify(pipeline)

@Controller()
export class AppController {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly appService: AppService ,
    private readonly s3Service: S3Service
  ) {}

  @ttl(30)
  @UseInterceptors(CustomCacheInterceptor)  //CacheInterceptor =>built-in   CustomCacheInterceptor=>custom
  @Get()
  async getHello(){
    const data = Date.now()
    return data
  }
  @Get("/sayHi")
  async sayHi(){
    await this.cacheManager.del("LOL")
    return {message:"Done"};
  }

  @Get("upload/*path")
  async getFile(
    @Req() req:Request,
    @Res() res:Response,

  ){
     const {download,fileName} = req.query as {download:string,fileName:string}
      const {path} = req.params as {path:string[]}
      const Key = path.join("/")
      const {Body,ContentType} = await this.s3Service.getAsset({Key})  //stream
      res.setHeader(   //define type
         "Content-Type",
         ContentType || "application/octet-stream"  // _ || stream
      )
      res.set("Cross-Origin-Resourse-Policy","cross-origin")
      if(download==="true"){
         res.setHeader("Content-Disposition",`attachment;filename="${fileName || Key.split("/").pop()}"`)//download
      }
      return await s3WriteStream(Body as NodeJS.ReadableStream,res)  //src of information
      
  }

  @Get("pre-signed/*path")
  async getFileLink(
    @Req() req:Request,

  ){
      const {download,fileName} = req.query as {download?:string,fileName?:string}
      const {path} = req.params as {path:string[]}
      const Key = path.join("/")
      return await this.s3Service.createPresignedFetchLink({Key,download,fileName})
  }
}


  // @CacheTTL(25000)
  // @UseInterceptors(CacheInterceptor)
  // @Get()
  // async getHello(){
  //   let data =  await this.cacheManager.get("LOL")
  //   if (data) {
  //     return data
  //   }
  //   data = Date.now()
  //   await this.cacheManager.set("LOL",data,15000)
  //   console.log("IN");
    
  //   return data
  //   // this.appService.getHello();
  // }
  // @Get("/sayHi")
  // async sayHi(){
  //   await this.cacheManager.del("LOL")
  //   return {message:"Done"};
  // }