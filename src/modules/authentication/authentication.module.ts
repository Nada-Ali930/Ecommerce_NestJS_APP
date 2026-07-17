import { MiddlewareConsumer, Module, RequestMethod } from "@nestjs/common";
import { AuthenticationController } from "./authentication.controller";
import { AuthenticationService } from "./authentication.service";
import { EmailService} from 'src/common/service';
import { SecurityService } from 'src/common/service/security/security.service';
import { defaultLanguage } from 'src/common/middleware';


@Module({
    imports:[],
    exports:[],
    controllers:[AuthenticationController],
    providers:[
        AuthenticationService,
        EmailService,
        SecurityService,
    ]
})
export class AuthenticationModule {
    configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(defaultLanguage)
      .forRoutes({path:'auth/*',method:RequestMethod.POST});
  }
}


//exports:[AuthenticationService]

    // consumer
    //   .apply(defaultLanguage)
     //   .exclude({path:"auth/signup/gmail",method:RequestMethod.POST})
    //   .forRoutes({path:'auth/*',method:RequestMethod.POST});




//     @Module({
//     imports:[UserModel],
//     exports:["Redis_Client",
//         AuthenticationService,
//         UserRepository,
//         CacheService,
//         EmailService,
//         SecurityService,
//         JwtService,
//         TokenService],
//     controllers:[AuthenticationController],
//     providers:[
//         {
//             provide:'Redis_Client',  //unique اسم
//             useFactory:async(configService:ConfigService) =>{
//                 const client = createClient({
//                     url:configService.get<string>('REDIS_URI')
//                 });
//                 client.on('error',(err)=>console.error('Redis Client Error 🤦‍♂️'))
//                 await client.connect()
//                 console.log('Redis connected 💖');
//                 return client;    
//             },
//             inject:[ConfigService]
//         },
//         AuthenticationService,
//         UserRepository,
//         CacheService,
//         EmailService,
//         SecurityService,
//         JwtService,
//         TokenService
//     ]
// })


    // imports:[SharedAuthenicationModule],