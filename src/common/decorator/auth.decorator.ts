import { applyDecorators, UseGuards } from "@nestjs/common"
import { RoleEnum, tokenTypeEnum } from "../enum"
import { Token } from "./token.decorator"
import { Role } from "./role.decorator"
import { AuthenticationGuard, AuthorizationGuard } from "../guard"


export const Auth = (roles:RoleEnum[],type:tokenTypeEnum = tokenTypeEnum.Access)=>{
    return applyDecorators(
        Token(type),    
        Role(roles),
        UseGuards(AuthenticationGuard,AuthorizationGuard)
    )
}