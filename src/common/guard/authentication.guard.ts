import { TokenService } from 'src/common/service';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { IAuthRequest } from '../interfaces';
import { Reflector } from '@nestjs/core';
import { tokenTypeEnum } from '../enum';
import { tokenTypeName } from '../decorator';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector:Reflector,
    private readonly tokenService:TokenService
  ){}
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean>  {
     
    try {
       const tokenType = this.reflector.getAllAndOverride<tokenTypeEnum>(tokenTypeName,[context.getHandler(),context.getClass()]) ?? tokenTypeEnum.Access
    // console.log({tokenType});
    
    let req!:IAuthRequest;
    let authorization!:string;

    switch (context.getType()) {
      case 'http':
        req = context.switchToHttp().getRequest()
        authorization = req.headers["authorization"] as string
        break;
        // case 'ws':
        // req = context.switchToWs().getClient()
        // authorization = req.headers["authorization"] as string
        // break;
      default:
        break;
    }
    
    const[schema , credentials] = authorization.split(" ") || [] 
        if(!schema||!credentials){
            throw new UnauthorizedException("missing authentication key or Invalid approach")
        }
        switch (schema) {
            case "Basic": 
                break;
            default:  
                req.credentials = await this.tokenService.decodeToken({token:credentials,tokenType})
                
                break;
        }
    
    return true;
  
    } catch (error:any) {
      throw new BadRequestException(error.message || "fail in authentication")
    }
}
}

//console.log(context);
//console.log({type:context.getType(),handeler:context.getHandler(),class:context.getClass()});