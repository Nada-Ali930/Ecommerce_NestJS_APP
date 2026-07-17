import { Controller, Get, MaxFileSizeValidator, ParseFilePipe, Patch, Req, UploadedFile, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { UserService } from "./user.service";
import { Auth, User } from "src/common/decorator";
import { RoleEnum } from "src/common/enum";
import type { HUserDocument } from "src/common/model";
import type { Request } from "express";
import type { IFile, IUser } from "src/common/interfaces";
import {  FileInterceptor } from "@nestjs/platform-express";
import { fileFieldValidation, cloudMulter } from "src/common/utils";



@Controller("user")
export class UserController {
    constructor(private readonly userService:UserService){}
    @Auth([RoleEnum.User])
    @Get()
    profile(
        @Req() req:Request,
        @User() user:HUserDocument
    ):IUser{
    //    const user = this.userService.profile()
    //    return {message:"done",data:{lang:req.headers['accept-language'],user}}
    return user
    }

    @UseInterceptors(FileInterceptor("attachment",cloudMulter({validation:fileFieldValidation.image})))  //امسك data
    @Auth([RoleEnum.User])
    @Patch("profile-image")
    async profileImage(
        @UploadedFile(new ParseFilePipe({fileIsRequired:false,validators:[new MaxFileSizeValidator({maxSize:2*1024*1024})]})) file:IFile,
        @Req() req:Request,
        @User() user:HUserDocument
    ):Promise<IUser>{
        return await this.userService.profileImage(file,user)
    }

    // @UseInterceptors(FilesInterceptor("attachments",3,cloudMulter({validation:fileFieldValidation.image})))  //امسك data
    // @Auth([RoleEnum.User])
    // @Patch("profile-cover-image")
    // profileCoverImage(
    //     @UploadedFiles(new ParseFilePipe({fileIsRequired:false,validators:[new MaxFileSizeValidator({maxSize:2*1024*1024})]})) files:Array<IFile>,
    //     @Req() req:Request,
    //     @User() user:HUserDocument
    // ):any{
    //     return files
    // }
   
    // @UseInterceptors(AnyFilesInterceptor(cloudMulter({validation:fileFieldValidation.image})))  //امسك data
    // @Auth([RoleEnum.User])
    // @Patch("uploads")
    // uploads(
    //     @UploadedFiles(new ParseFilePipe({fileIsRequired:false})) files:Array<IFile>,
    //     @Req() req:Request,
    //     @User() user:HUserDocument
    // ):any{
    //     return files
    // }
}
 























// return of({message:"done",data:{user}}).pipe(delay(15000))

    // profile(
    //     @Req() req:IAuthRequest
    // ){
    // //    const user = this.userService.profile()
    //    return {message:"done",data:{user: req.credentials.user}}
    // }

//    @Token(tokenTypeEnum.Access)    
//     @Role([RoleEnum.Admin])
//     @UseGuards(AuthenticationGuard,AuthorizationGuard)

//////Local Multer


    // @UseInterceptors(FileInterceptor("attachment",localMulter({validation:fileFieldValidation.image,folder:"User"})))  //امسك data
    // @Auth([RoleEnum.User])
    // @Patch("profile-image")
    // profileImage(
    //     @UploadedFile(new ParseFilePipe({fileIsRequired:false,validators:[new MaxFileSizeValidator({maxSize:2*1024*1024})]})) file:IFile,
    //     @Req() req:Request,
    //     @User() user:HUserDocument
    // ):any{
    //     return file
    // }

    // @UseInterceptors(FilesInterceptor("attachments",3,localMulter({validation:fileFieldValidation.image,folder:"User"})))  //امسك data
    // @Auth([RoleEnum.User])
    // @Patch("profile-cover-image")
    // profileCoverImage(
    //     @UploadedFiles(new ParseFilePipe({fileIsRequired:false,validators:[new MaxFileSizeValidator({maxSize:2*1024*1024})]})) files:Array<IFile>,
    //     @Req() req:Request,
    //     @User() user:HUserDocument
    // ):any{
    //     return files
    // }
   
    // //many fields
    // // @UseInterceptors(FileFieldsInterceptor([{name:"profile",maxCount:1},{name:"cover",maxCount:3}],localMulter({validation:fileFieldValidation.image,folder:"User"})))  //امسك data
    // // @Auth([RoleEnum.User])
    // // @Patch("uploads")
    // // uploads(
    // //     @UploadedFiles(new ParseFilePipe({fileIsRequired:false})) files:{profile:Array<IFile>,cover:Array<IFile>},
    // //     @Req() req:Request,
    // //     @User() user:HUserDocument
    // // ):any{
    // //     return files
    // // }

    // @UseInterceptors(AnyFilesInterceptor(localMulter({validation:fileFieldValidation.image,folder:"User"})))  //امسك data
    // @Auth([RoleEnum.User])
    // @Patch("uploads")
    // uploads(
    //     @UploadedFiles(new ParseFilePipe({fileIsRequired:false})) files:Array<IFile>,
    //     @Req() req:Request,
    //     @User() user:HUserDocument
    // ):any{
    //     return files
    // }