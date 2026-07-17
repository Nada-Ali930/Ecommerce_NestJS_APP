import { TokenService } from 'src/common/service';
import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { tokenTypeEnum } from '../enum';

export const preAuthMiddleware = (req:Request & {tokenType:tokenTypeEnum},res:Response,next:NextFunction)=>{
    if(!req.headers['authorization']){
       return res.status(401).json({message:"missing authorization"})
    }
    next()
} 


@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  constructor(
    private readonly tokenService:TokenService
  ){
  }
  async use(req: Request & {tokenType:tokenTypeEnum}, res: Response, next: NextFunction) {
    const [Key,token] = req.headers['authorization']?.split(' ') as string[]
    const {user,decodedToken} = await this.tokenService.decodeToken({token,tokenType:req.tokenType})
    console.log({user,decodedToken});
    
    next();
  }
}










// export const preAuthMiddleware = (tokenType?:tokenTypeEnum)=>{
//   return (req:Request & {tokenType:tokenTypeEnum},res:Response,next:NextFunction)=>{
//     if(!req.headers['authorization']){
//        return res.status(401).json({message:"missing authorization"})
//     }
//     req.tokenType = tokenType as tokenTypeEnum
//     next()
//   } 
// } 

// @Injectable()
// export class AuthenticationMiddleware implements NestMiddleware {
//   constructor(
//     private readonly tokenService:TokenService
//   ){
//   }
//   async use(req: Request & {tokenType:tokenTypeEnum}, res: Response, next: NextFunction) {
//     const [Key,token] = req.headers['authorization']?.split(' ') as string[]
//     const {user,decodedToken} = await this.tokenService.decodeToken({token,tokenType:req.tokenType})
//     console.log({user,decodedToken});
    
//     next();
//   }
// }