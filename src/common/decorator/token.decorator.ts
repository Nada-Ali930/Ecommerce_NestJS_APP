import { SetMetadata } from "@nestjs/common"
import { tokenTypeEnum } from "../enum"

export const tokenTypeName = "tokenType"
export const Token = (tokenType:tokenTypeEnum = tokenTypeEnum.Access)=>{
    return SetMetadata(tokenTypeName,tokenType)
}