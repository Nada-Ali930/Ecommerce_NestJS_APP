import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IUser } from './../interfaces/user.interface';
import { HydratedDocument, Types } from 'mongoose';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import { randomUUID } from 'node:crypto';
import { UserRepository } from '../repository';
import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CacheService } from '../service/cashe.service';
import { RoleEnum, tokenTypeEnum } from '../enum';

type SignturesType = {accessSignture:string,refreshSignture:string}

@Injectable()
export class TokenService{
     private USER_ACCESS_TOKEN_SECRET_KEY:string;
     private SYSTEM_ACCESS_TOKEN_SECRET_KEY:string;
     private SYSTEM_REFRESH_TOKEN_SECRET_KEY:string;
     private USER_REFRESH_TOKEN_SECRET_KEY:string;
     private REFRESH_TOKEN_EXPIRES_IN:number;
     private ACCESS_TOKEN_EXPIRES_IN:number;
    
     constructor(
        private readonly jwtService:JwtService,
        private readonly configService:ConfigService,
        private readonly userRepository:UserRepository,
        private readonly redis:CacheService
    ){
        this.USER_ACCESS_TOKEN_SECRET_KEY=this.configService.get("USER_ACCESS_TOKEN_SECRET_KEY") as string;
        this.SYSTEM_ACCESS_TOKEN_SECRET_KEY=this.configService.get("SYSTEM_ACCESS_TOKEN_SECRET_KEY") as string;
        this.SYSTEM_REFRESH_TOKEN_SECRET_KEY=this.configService.get("SYSTEM_REFRESH_TOKEN_SECRET_KEY") as string;
        this.USER_REFRESH_TOKEN_SECRET_KEY=this.configService.get("USER_REFRESH_TOKEN_SECRET_KEY") as string;
        this.REFRESH_TOKEN_EXPIRES_IN = Number(this.configService.get("REFRESH_TOKEN_EXPIRES_IN"));
        this.ACCESS_TOKEN_EXPIRES_IN = Number(this.configService.get("ACCESS_TOKEN_EXPIRES_IN"));
    }
    async sign ({
        payload,
        secret = this.USER_ACCESS_TOKEN_SECRET_KEY,
        options
    }:{
        payload:  object,
        secret?: string,
        options?: SignOptions 
    }):Promise<string>{
        return await this.jwtService.signAsync(payload,{secret,...options})
    }

    async verify ({
        token,
        secret = this.USER_ACCESS_TOKEN_SECRET_KEY,
    }:{
        token: string,
        secret?: string,
    }):Promise<JwtPayload>{
        return this.jwtService.verifyAsync(token,{secret}) as JwtPayload
    }

    async detectSignturesLevel (role:RoleEnum):Promise<SignturesType>{
       let signatures : SignturesType 
       switch (role) {
        case RoleEnum.Admin:
          signatures={accessSignture:this.SYSTEM_ACCESS_TOKEN_SECRET_KEY,refreshSignture:this.SYSTEM_REFRESH_TOKEN_SECRET_KEY}
          break;
        default:
          signatures={accessSignture:this.USER_ACCESS_TOKEN_SECRET_KEY,refreshSignture:this.USER_REFRESH_TOKEN_SECRET_KEY}
          break;
       }
       return signatures
    }
    
    async getTokenSignture (tokenType=tokenTypeEnum.Access,role:RoleEnum):Promise<string>{
      const signatures=await this.detectSignturesLevel(role) 
       let signature:string;
       switch (tokenType) {
        case tokenTypeEnum.Refresh:
          signature=signatures.refreshSignture
          break;
        default:
          signature=signatures.accessSignture
          break;
       }
       return signature
    }
    
    async decodeToken ({token,tokenType=tokenTypeEnum.Access}:{token:string,tokenType?:tokenTypeEnum}):Promise<{
        user:HydratedDocument<IUser>,
        decodedToken:JwtPayload
    }>{
      const decodedToken = jwt.decode(token) as JwtPayload 
      if(!decodedToken?.aud?.length){
        throw new BadRequestException("Missing token audience")
      }
      const [tokenApproach,level] = decodedToken.aud || []
      if(tokenApproach ==undefined||level==undefined){
        throw new BadRequestException("Missing token audience")
      }
      if(tokenType!==tokenApproach  as unknown as tokenTypeEnum){
        throw new ConflictException(`unexpected token mechanism we expected ${tokenType} while have used ${tokenApproach}`)
      }
    
      if(decodedToken.jti && await this.redis.get(this.redis.revokeTokenKey({userId:decodedToken.sub as string,jti:decodedToken.jti}))){
        throw new UnauthorizedException("Invalid login session")
      }
      const secret = await this.getTokenSignture(tokenApproach as unknown as tokenTypeEnum,level as unknown as RoleEnum)
      
      const verifiyData= jwt.verify(token,secret)
      const user = await this.userRepository.findOne({
           filter:{
             _id:verifiyData.sub
           }
        }) 
        if(!user){
            throw new NotFoundException("Not Register Account")
        }
        
        if(user.changeCredentialTime && user.changeCredentialTime?.getTime()>= (decodedToken.iat as number || 0)*1000){
          throw new UnauthorizedException("Invalid Login Session")
        }
        return {user,decodedToken}
    }
    
    async createLoginCredentials (user:HydratedDocument<IUser>,issuer:string):Promise<{access_token : string,refresh_token : string}>{
      const {accessSignture,refreshSignture}=await this.detectSignturesLevel(user.role)
      const jwtid = randomUUID()
      const access_token = await this.sign({
        payload:{sub:user._id,extra:250},
        secret:accessSignture,
        options:{
          issuer,
          audience:[tokenTypeEnum.Access as unknown as string,user.role as unknown as string],
          expiresIn:this.ACCESS_TOKEN_EXPIRES_IN, //1800
          jwtid
        }
      })  
      const refresh_token = await this.sign({
        payload:{sub:user._id,extra:250},
        secret:refreshSignture,
        options:{
          issuer,
          audience:[tokenTypeEnum.Refresh as unknown as string,user.role as unknown as string],
          expiresIn:this.REFRESH_TOKEN_EXPIRES_IN,  //60*60*24*365
          jwtid
        }
      }) 
    
      return {access_token,refresh_token}
    }

    async createRevokeToken ({userId,jti,ttl}:{userId:Types.ObjectId | string,jti:string,ttl:number}){
        await this.redis.set({
            key:this.redis.revokeTokenKey({userId,jti}),
            value:jti,
            ttl
        })
        return ;
    }
    
}