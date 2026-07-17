import { ConfigService } from '@nestjs/config';
import { SecurityService } from '../../common/service/security/security.service';
import { EmailService , CacheService, TokenService  } from '../../common/service';
import { UserRepository } from './../../common/repository/user.repository';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { ConfirmEmailDto, LoginDto, resendConfirmEmailDto, SignupDto } from "./dto/authentication.dto";
import { IUser } from "src/common/interfaces";
import { EmailEnum, ProviderEnum } from 'src/common/enum';
import { createRondomOtp } from 'src/common/utils';
import { emailEvent } from 'src/common/event';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { LoginResponse } from './entities/authentication.entity';
// import {sign} from 'jsonwebtoken'
// import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthenticationService {
    constructor(
        private readonly configService:ConfigService,
        private readonly emailService:EmailService,
        private readonly redis:CacheService,
        private readonly userRepository:UserRepository,
        private readonly securityService:SecurityService,
        // private readonly jwtService:JwtService
        private readonly tokenService:TokenService
    ){}


    public async signup({email,username,password,phone}:SignupDto):Promise<IUser>{    //:SignupResponse
        const checkUserExist = await this.userRepository.findOne({
            filter:{email},
            projection:"email",
            options:{lean:true}
        })
        console.log(checkUserExist);
        if(checkUserExist){
            throw new ConflictException("Email Exist")
        }
        const user = await this.userRepository.createOne({
            data:{
                email,
                username,
                password,
                phone:phone as string
            }
        })       
        if(!user){
            throw new BadRequestException("fail")
        }
        await this.sendEmailOtp({email,subject:EmailEnum.confirmEmail,title:"Verify Email"})
        return user.toJSON()
    }

    private async sendEmailOtp ({email,subject,title}:{
        email:string,
        subject:EmailEnum,
        title:string
    }):Promise<void>{
      const isBlockedTTL = await this.redis.ttl(this.redis.blockOtpKey({email,subject}))
      
      if(isBlockedTTL>0){
        throw new BadRequestException(`sorry we cannot request new otp while are blocked please try again after ${isBlockedTTL}`)
      }
      const remainingOtpTTL = await this.redis.ttl(this.redis.otpKey({email,subject}))
      if(remainingOtpTTL>0){
        throw new BadRequestException(`sorry we cannot request new otp while current otp still active please try again after ${remainingOtpTTL}`)
      }
      const maxTrial = await this.redis.get(this.redis.maxAttempsOtpKey({email,subject}))
      if(maxTrial>=3){
        await this.redis.set({
          key:this.redis.blockOtpKey({email,subject}),
          value:1,
          ttl:7*60  //block 7 minit
        })
         throw new BadRequestException(`you have reached max trial`)
      }
      const code = await createRondomOtp()
      await this.redis.set({
        key:this.redis.otpKey({email,subject}),   // `OTP::User::${email}`
        value:await this.securityService.generateHash({plaintext:`${code}`}),
        ttl:120
      })
      emailEvent.emit("sendEmail",async()=>{
         await this.emailService.sendEmail({
           to:email,
           subject,
           html:this.emailService.emailTemplete({code,title})
         })
         await this.redis.incr(this.redis.maxAttempsOtpKey({email,subject}))
      })
      
    }

    public async confirmEmail({email,otp}:ConfirmEmailDto):Promise<void> {
      const account = await this.userRepository.findOne({
        filter:{email,confirmEmail:{$exists:false},provider:ProviderEnum.System}
      })
      if(!account){
        throw new NotFoundException("Fail to find matching account")
      }
      const hashOtp = await this.redis.get(this.redis.otpKey({email,subject:EmailEnum.confirmEmail}))
      if(!hashOtp){
        throw new NotFoundException("Expired OTP")
      }
      if(!await this.securityService.compareHash({plaintext:otp,ciphertext:hashOtp})){
        throw new ConflictException("Invalid otp")
      }
      account.confirmEmail = new Date();
      await account.save()
      await this.redis.deletekey(await this.redis.keys(this.redis.otpKey({email})))  //prefix 
      return ;
    
    }
    
    public async resendConfirmEmail({email}:resendConfirmEmailDto):Promise<void>{
      const account = await this.userRepository.findOne({
        filter:{email,confirmEmail:{$exists:false},provider:ProviderEnum.System}
      })
      if(!account){
        throw new NotFoundException("Fail to find matching account")
      }
    
      await this.sendEmailOtp({email,subject:EmailEnum.confirmEmail,title:"Verify Email"})
      return ;
    
    }

    public async login(inputs:LoginDto,issuer:string):Promise<LoginResponse>{
           const {email,password,FCM} = inputs
           const user = await this.userRepository.findOne({
               filter:{
                email,
                provider:ProviderEnum.System,
                confirmEmail:{$exists:true}
                }
            })
            if(!user){
                throw new NotFoundException("Invalid login credentials")
            }
    
            if (!await this.securityService.compareHash({plaintext:password,ciphertext:user.password})){  
                throw new NotFoundException("Invalid login credentials")  
            } 
              
            // return await this.jwtService.signAsync({sub:user._id},{expiresIn:60,secret:"kknnnnnkol"})
            return await this.tokenService.createLoginCredentials(user,issuer)
    }

    private async verifyGoogleAccount(idToken:string):Promise<TokenPayload>{
         const client = new OAuth2Client();
          const ticket = await client.verifyIdToken({
            idToken,
            audience: this.configService.get("CLIENT_IDS"), 
          });
          const payload = ticket.getPayload();
          if(!payload?.email_verified){
            throw new BadRequestException("Invalid Id token Payload")
            
          }
         return payload
    }
    
       
    public async LoginWithGmail(idToken:string,issuer:string):Promise<LoginResponse>{
    
       const payload = await this.verifyGoogleAccount(idToken)
       const user = await this.userRepository.findOne({
          filter:{email:payload.email as string , provider:ProviderEnum.Google}
       })
       if(!user){
          throw new NotFoundException("Not Register Account")
       }
    
       return await this.tokenService.createLoginCredentials(user,issuer); 
    }
    
    public async signupWithGmail(idToken:string,issuer:string):Promise<{status:number, credentials:LoginResponse}>{
    
       const payload = await this.verifyGoogleAccount(idToken)
       console.log(payload);
       const checkUserExist = await this.userRepository.findOne({
          filter:{email:payload.email as string}
       })
       if(checkUserExist){
        if(checkUserExist.provider != ProviderEnum.Google){
          throw new ConflictException("Invalid provider")
        }
        return {status:200,credentials:await this.LoginWithGmail(idToken,issuer)};  //Login with gmail
       }
    
       const user = await this.userRepository.createOne({
        data:{
          firstName:payload.given_name as string,
          lastName:payload.family_name as string,
          email:payload.email as string,
          profilePicture:payload.picture as string,
          confirmEmail:new Date() ,
          provider:ProviderEnum.Google
        }
       })
       return {status:201,credentials:await this.tokenService.createLoginCredentials(user,issuer)};   
    }
}



    // async signup(data:SignupDto):Promise<IUser>{
    //     const checkUserExist = await this.userRepository.findOne({filter:{email:data.email}})
    //     if(checkUserExist){
    //         throw new ConflictException("Email Exist")
    //     }
    //     const user = await this.userRepository.createOne({data})
    //     return user.toJSON()
    // }