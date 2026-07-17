import { Transform } from "class-transformer";
import { IsBoolean, IsBooleanString, IsEmail, IsNotEmpty, IsOptional, IsString, IsStrongPassword, Matches, MaxLength, MinLength, ValidateIf } from "class-validator";
import { IsMatch } from "src/common/decorator";
export class resendConfirmEmailDto{
    @IsEmail({},{message:"Email is Required"})
    email!:string
}

export class ConfirmEmailDto extends resendConfirmEmailDto{
    @Matches(/^\d{6}$/) 
    otp!:string
}

export class LoginDto extends resendConfirmEmailDto{
     
    @IsStrongPassword({minNumbers:3,minUppercase:1,minLowercase:1,minSymbols:1})
    password!:string;

    @IsOptional()
    @IsString()
    FCM?:string

}

export class SignupDto extends LoginDto{
    @MinLength(2,{message:"min is 2 char"})
    @MaxLength(55)
    @IsNotEmpty()
    username!:string;

    @IsOptional()
    @IsString()
    phone?:string;

    @ValidateIf((data:any)=>{  //return boolean
        // console.log(data);  //شايل كل البيانات 
        return Boolean(data.password)
    })
    @IsMatch(['password'],{message:"password miss match"})
    confirmPassword!:string;
}
export class SignupWithGmailDto {
    @IsNotEmpty()
    idToken!:string;
}

// export class SignupQueryDto {
//     @Transform(({value})=>{
//        if(value == "true") value = Boolean(true)
//        if(value == "false") value = Boolean(false)
//        return value
//     })
//     @IsBoolean()
//     flag!:boolean
// }












// import {z} from "zod";
// import { login, signup } from "../authentication.validation";

// export type SignupDto = z.infer<typeof signup>
// export type LoginDto = z.infer<typeof login>



// export class SignupDto {
//     username!:string;
//     email!:string;
//     password!:string;
//     confirmPassword!:string;
// }


