import { AuthenticationService } from './authentication.service';
import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Req, Res, UseInterceptors, UsePipes, ValidationPipe } from "@nestjs/common";

import  { ConfirmEmailDto, LoginDto, resendConfirmEmailDto, SignupDto, SignupWithGmailDto } from './dto/authentication.dto';
import type { Request ,Response} from 'express';
import { WatchInterceptor } from 'src/common/interceptor';
import { IUser } from 'src/common/interfaces';
import { LoginResponse } from './entities/authentication.entity';

@UsePipes(new ValidationPipe({
    stopAtFirstError:true,
    whitelist:true,
    forbidNonWhitelisted:true,
}))
@Controller("auth")
export class AuthenticationController {
    constructor(private readonly authenticationService:AuthenticationService){}
    
    @Post("signup")
    async signup(

        @Body(
        ) body : SignupDto ,

    ):Promise<IUser>{
      console.log(body);
    //   const user = await this.authenticationService.signup(body)
    //   return {message:"done",data:{user}}
    return  await this.authenticationService.signup(body)
    }
    
    @Patch("confirm-email")
    async confirmEmail(
        @Body(
        ) body : ConfirmEmailDto
    ):Promise<void>{
       await this.authenticationService.confirmEmail(body)
       return ;
    }

    @Patch("resend-confirm-email")
    async ResendConfirmEmail(
        @Body(
        ) body : resendConfirmEmailDto
    ):Promise<void>{
       await this.authenticationService.resendConfirmEmail(body)
       return ;
    }
  
    @HttpCode(HttpStatus.OK) //200
    @Post("login")
    async login(
        @Req() req:Request ,
        @Body() body :LoginDto
    ):Promise<LoginResponse>{
        // console.log({lang:req.headers['accept-language']});
        // const credentials = await this.authenticationService.login(body,`${req.protocol}://${req.host}`)
        // return {message:'done',data:credentials}
        return await this.authenticationService.login(body,`${req.protocol}://${req.host}`)
    }
    
    @UseInterceptors(WatchInterceptor)
       
    @Post("signup/gmail")
    async signupWithGmail(
        @Body() body : SignupWithGmailDto ,
        @Req() req:Request ,
        @Res({passthrough:true}) res:Response
    ):Promise<LoginResponse>{ 
      const {status,credentials} = await this.authenticationService.signupWithGmail(body.idToken,`${req.protocol}//${req.host}`)
      res.status(status)
    //   return {message:"done",data:credentials}
      return credentials
    }
}

// import { CustomValidationPipe } from 'src/common/pipe';
// import { login, signup } from './authentication.validation';
// import type { Request , Response} from "express";
// import type { LoginDto, SignupDto } from './dto/authentication.dto';

// @Redirect("/auth/login")
// @Body() body :any,
// @Req() req :Request
// @Res({passthrough:true}) res :Response
// res.status(500)
// return "done"
// console.log(req);   
// console.log(body); 
// return res.status(200).json({message:"done"})


// @Body("age",new ParseIntPipe({
//     // errorHttpStatusCode:401,
//     exceptionFactory(error) {
// throw new HttpException("badRequest",405)
//     },
//     optional:true
// })) age :number,

////////////Dto validation

 // @Body(
 //     new CustomValidationPipe<SignupDto>(signup)
 // ) body : SignupDto

// @Body(
//     new CustomValidationPipe<LoginDto>(login)
// ) body :LoginDto


// skipUndefinedProperties:true,
// skipNullProperties:true
// skipMissingProperties:true,
// dismissDefaultMessages:true,
// disableErrorMessages:true


    // @Post("signup/:lol")
    // signup(
    //     @Body(
    //         new ValidationPipe({
    //             stopAtFirstError:true,
    //             whitelist:true,
    //             forbidNonWhitelisted:true,
    //         })
    //     ) body : SignupDto ,
    //     @Query(
    //         new ValidationPipe({
    //             stopAtFirstError:true,
    //             whitelist:true,
    //             forbidNonWhitelisted:true,
    //         })
    //     ) query : SignupQueryDto ,
    //     @Param(
    //         new ValidationPipe({
    //             stopAtFirstError:true,
    //             whitelist:true,
    //             forbidNonWhitelisted:true,
    //         })
    //     ) params : SignupParamsDto
    // )


//     export class SignupParamsDto {
//     @IsBoolean()
//     lol!:boolean
// }

        // @Query(
           
        // ) query : SignupQueryDto ,