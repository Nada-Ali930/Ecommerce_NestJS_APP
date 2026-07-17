import { Global, Module } from "@nestjs/common";
import { UserModel } from "../model";
import { UserRepository } from "../repository";
import { CacheService, TokenService } from "../service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { createClient } from "redis";
import { ProductModule } from "src/modules/product/product.module";


@Global()
@Module({
    imports:[UserModel, ProductModule],
    exports:[
        "Redis_Client",
        UserRepository,
        CacheService,
        JwtService,
        TokenService],
    providers:[
        {
            provide:'Redis_Client',  //unique اسم
            useFactory:async(configService:ConfigService) =>{
                const client = createClient({
                    url:configService.get<string>('REDIS_URI')
                });
                client.on('error',(err)=>console.error('Redis Client Error 🤦‍♂️'))
                await client.connect()
                console.log('Redis connected 💖');
                return client;    
            },
            inject:[ConfigService]
        },
        UserRepository,
        CacheService,
        JwtService,
        TokenService
    ]
})

export class SharedAuthenicationModule {
    
}