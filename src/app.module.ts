import { DB_URI } from './config/config';

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthenticationModule } from './modules/authentication/authentication.module';
import { userModule } from './modules/user/user.module';
import { ProductModule } from './modules/product/product.module';
import { CategoryModule } from './modules/category/category.module';
import { OrderModule } from './modules/order/order.module';
import { BrandModule } from './modules/brand/brand.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { SharedAuthenicationModule } from './common/modules';
import { S3Service } from './common/service';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath:[".env.development",".env.production"],
      isGlobal:true
    }),
    // MongooseModule.forRoot(process.env.DB_URI as string,{
    //   serverSelectionTimeoutMS:30000,
    //    onConnectionCreate: (connection: Connection) => {
    //       connection.on('connected', () => console.log('DB connected sucessfuly ✅'));
    //       connection.on('open', () => console.log('DB open'));
    //       connection.on('disconnected', () => console.log('disconnected ❌'));
    //       connection.on('reconnected', () => console.log('reconnected'));
    //       connection.on('disconnecting', () => console.log('disconnecting'));

    //       return connection;
    //    },

    // }),
    
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
         uri: configService.get<string>('DB_URI'),
         onConnectionCreate: (connection: Connection) => {
            connection.on('connected', () => console.log('DB connected sucessfuly ✅'));
            connection.on('open', () => console.log('DB connection is open 👌'));
            connection.on('disconnected', () => console.log('disconnected ❌'));
            connection.on('reconnected', () => console.log('reconnected'));
            connection.on('disconnecting', () => console.log('disconnecting'));

            return connection;
         },
      }),
      inject: [ConfigService],
    }),
    CacheModule.register({
      isGlobal:true,
      ttl:10000
    }),
    SharedAuthenicationModule,
    AuthenticationModule,
    userModule,
    ProductModule,
    CategoryModule,
    OrderModule,
    BrandModule
  ],
  controllers: [AppController],
  providers: [AppService,S3Service],
})
export class AppModule {}
