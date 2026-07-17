import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { IAuthRequest } from '../interfaces';
import { Reflector } from '@nestjs/core';
import { RoleEnum} from '../enum';
import { roleName } from '../decorator';
import { HUserDocument } from '../model';

@Injectable()
export class AuthorizationGuard implements CanActivate {
  constructor(
    private readonly reflector:Reflector
  ){}
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean>  {
     
    const roles = this.reflector.getAllAndOverride<RoleEnum[]>(roleName,[context.getHandler(),context.getClass()]) ?? [RoleEnum.User]
    
    let user!:HUserDocument;

    switch (context.getType()) {
      case 'http':
        user = (context.switchToHttp().getRequest() as IAuthRequest).credentials.user
        break;
      default:
        break;
    }
    
    return roles.includes(user.role);
  }
}

