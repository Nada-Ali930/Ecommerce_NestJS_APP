import { Reflector } from '@nestjs/core';
import  { Injectable , NestInterceptor , ExecutionContext , CallHandler } from '@nestjs/common';
import { Observable, of} from 'rxjs';
import { tap } from 'rxjs/operators';
import { CacheService } from '../service';
import { personalCacheName, ttlName } from '../decorator';
import { IAuthRequest } from '../interfaces';

@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
    constructor(
        private readonly redis:CacheService,
        private readonly reflector:Reflector
    ){}
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const ttl:number = this.reflector.getAllAndOverride<number>(ttlName,[context.getHandler(),context.getClass()])??10 //10s
    //personalCache
    const usePersonalUser:boolean = this.reflector.getAllAndOverride<boolean>(personalCacheName,[context.getHandler(),context.getClass()])??false //10s
    let userId!:string;

    let url!:string;
    switch (context.getType()) {
        case 'http':
           //personalCache
            const req:IAuthRequest = context.switchToHttp().getRequest()
            url = context.switchToHttp().getRequest().url
            userId = req.credentials?.user?._id?.toString()
            break;
    
        default:
            break;
    }
    console.log({url});


    // const cacheKey =  this.redis.getCacheKey(url)
    const cacheKey =  this.redis.getCacheKey(url,usePersonalUser?userId:undefined)
    console.log({cacheKey});
    

    const data = await this.redis.get(cacheKey)
    if (data) {
       return of(data)   //ارجع data
    }
    
    return next.handle().pipe(
      tap(async(value) => {
        await this.redis.set({key:cacheKey,value,ttl})
      } ),   //tab لا تعدل فى الداتا
    );
  }
}
