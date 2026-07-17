import { ConfigService } from '@nestjs/config';
import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { createReadStream } from 'node:fs';
import { Upload } from '@aws-sdk/lib-storage';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageApproachEnum, UploadApproachEnum } from '../enum';

@Injectable()
export class S3Service {
    private AWS_ACCESS_KEY_ID:string;
    private AWS_BUCKET_NAME:string;
    private AWS_REGION:string;
    private AWS_SECRET_ACCESS_KEY_ID:string;
    private AWS_EXPIRES_IN:number;
    private APPLICATION_NAME:string;

    private client:S3Client;
    //build connection
    constructor(
       private configService:ConfigService 
    ){

        this.AWS_ACCESS_KEY_ID = this.configService.get<string>("AWS_ACCESS_KEY_ID") as string 
        this.AWS_BUCKET_NAME = this.configService.get<string>("AWS_BUCKET_NAME") as string 
        this.AWS_REGION = this.configService.get<string>("AWS_REGION") as string 
        this.AWS_SECRET_ACCESS_KEY_ID = this.configService.get<string>("AWS_SECRET_ACCESS_KEY_ID") as string 
        this.AWS_EXPIRES_IN = Number(this.configService.get<string>("AWS_EXPIRES_IN")) 
        this.APPLICATION_NAME = this.configService.get<string>("APPLICATION_NAME") as string

        this.client = new S3Client({   //configration
           region:this.AWS_REGION,
           credentials:{
            accessKeyId:this.AWS_ACCESS_KEY_ID,
            secretAccessKey:this.AWS_SECRET_ACCESS_KEY_ID
           }
        })
    }
    //upload file

    async uploadAsset({
        storageApproach = StorageApproachEnum.Memory,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",   //custom directory
        file,
        ACL = ObjectCannedACL.private,  //access control list
        ContentType
    }:{
        storageApproach?:StorageApproachEnum,
        Bucket?:string,
        path?:string,
        file:Express.Multer.File,
        ACL?:ObjectCannedACL,
        ContentType?:string | undefined 
    }):Promise<string>{
        const command = new PutObjectCommand({
            Bucket,
            Key:`${this.APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,  //مكان التخزين على الجهاز   
            ACL,
            Body:storageApproach === StorageApproachEnum.Memory ? file.buffer : createReadStream(file.path),             //Memory
            ContentType:file.mimetype || ContentType
        })
         //Run command
         if(!command.input?.Key){  //return image relative path on s3
            throw new BadRequestException("Fail to Upload this asset")
         }
        //console.log(command);
         
        await this.client.send(command)

        return command.input?.Key
    }

    async uploadLargeAsset({
        storageApproach = StorageApproachEnum.Disk,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",   //custom directory
        file,
        ACL = ObjectCannedACL.private,  //access control list
        ContentType,
        partSize = 5 //5 mega
    }:{
        storageApproach?:StorageApproachEnum,
        Bucket?:string,
        path?:string,
        file:Express.Multer.File,
        ACL?:ObjectCannedACL,
        ContentType?:string | undefined,
        partSize?:number
    }):Promise<CompleteMultipartUploadCommandOutput>{
       const uploadFile = new Upload({
        client:this.client,
        params:{
            Bucket,
            Key:`${this.APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,  //مكان التخزين على الجهاز   
            ACL,
            Body:storageApproach === StorageApproachEnum.Memory ? file.buffer : createReadStream(file.path),             //Memory
            ContentType:file.mimetype || ContentType
        },
        partSize:partSize*1024*1024  
       })

       uploadFile.on("httpUploadProgress",(progress)=>{
          console.log(progress);
          console.log(`File Upload is ${(progress.loaded as number)/(progress.total as number) * 100}`);
          
       })
       return await uploadFile.done()
    }
    
    async uploadAssets({
        storageApproach = StorageApproachEnum.Memory,
        uploadApproach = UploadApproachEnum.Small,
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",   //custom directory
        files,
        ACL = ObjectCannedACL.private,  //access control list
        ContentType
    }:{
        storageApproach?:StorageApproachEnum,
        uploadApproach?:UploadApproachEnum,
        Bucket?:string,
        path?:string,
        files:Express.Multer.File[],
        ACL?:ObjectCannedACL,
        ContentType?:string
    }):Promise<string[]> {
    
        let urls:string[] = []
        if (uploadApproach === UploadApproachEnum.Large) {
          const data = await Promise.all(
             files.map((file)=>{
                return  this.uploadLargeAsset({
                   storageApproach,
                   Bucket ,
                   path ,   
                   file,
                   ACL ,  
                   ContentType
                })
            })
         )
        urls = data.map(ele=>ele.Key as string)
        }else{
           urls = await Promise.all(
            files.map((file)=>{
                return  this.uploadAsset({
                   storageApproach,
                   Bucket ,
                   path ,   
                   file,
                   ACL ,  
                   ContentType
                })
            })
           )
        }


        return urls
    }

    async createPresignedUploadLink({
        Bucket = this.AWS_BUCKET_NAME,
        path = "general",
        expiresIn = this.AWS_EXPIRES_IN, 
        ContentType,
        Originalname
    }:{
        Bucket?:string,
        path?:string,
        expiresIn?:number,
        ContentType:string,
        Originalname:string
    }):Promise<{url:string,Key:string}>{
        const command = new PutObjectCommand({
            Bucket,
            Key:`${this.APPLICATION_NAME}/${path}/${randomUUID()}__${Originalname}`,  
            ContentType
        })
        
        const url = await getSignedUrl(this.client,command,{expiresIn})
        if(!command.input?.Key){  //return image relative path on s3
            throw new BadRequestException("Fail to Upload this asset")
         }
        return {url,Key:command.input.Key}
    }

    async createPresignedFetchLink({
        Bucket = this.AWS_BUCKET_NAME,
        Key,
        expiresIn = this.AWS_EXPIRES_IN,
        fileName,
        download
    }:{
        Bucket?:string,
        Key:string,
        expiresIn?:number,
        fileName?:string,
        download?:string
    }):Promise<string>{
        const command = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition:download==="true" ?`attachment;filename="${fileName || Key.split("/").pop()}"`:undefined
        })
        
        const url = await getSignedUrl(this.client,command,{expiresIn})
        return url
    }

    async getAsset({
        Bucket = this.AWS_BUCKET_NAME,
        Key
    }:{
        Bucket?:string,
        Key:string
    }):Promise<GetObjectCommandOutput>{
        const command = new GetObjectCommand({
            Bucket,
            Key 
        })
         
        return await this.client.send(command)

        
    }
    //DELETE

    async deleteAsset({
        Bucket = this.AWS_BUCKET_NAME,
        Key
    }:{
        Bucket?:string,
        Key:string
    }):Promise<DeleteObjectCommandOutput>{
        const command = new DeleteObjectCommand({
            Bucket,
            Key 
        })
             
        return await this.client.send(command)
    }

    async deleteAssets({
        Bucket = this.AWS_BUCKET_NAME,
        Keys
    }:{
        Bucket?:string,
        Keys:{Key:string}[]
    }):Promise<DeleteObjectsCommandOutput>{
        const command = new DeleteObjectsCommand({
            Bucket,
            Delete:{
                Objects:Keys,
                Quiet:false   //extra information  default:true
            }
        })

        return await this.client.send(command)
    }

    async listFolderDir({
        Bucket = this.AWS_BUCKET_NAME,
        prefix   //مسار الفايل
    }:{
        Bucket?:string,
        prefix:string
    }):Promise<ListObjectsV2CommandOutput>{
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix:`${this.APPLICATION_NAME}/${prefix}`
        })
         
        return await this.client.send(command)

    }


    async deleteFolderByPrefix({
        Bucket = this.AWS_BUCKET_NAME,
        prefix   //مسار الفايل
    }:{
        Bucket?:string,
        prefix:string
    }):Promise<DeleteObjectCommandOutput>{
        const result = await this.listFolderDir({Bucket,prefix})
        const Keys = result.Contents?.map(ele=>{return {Key:ele.Key}}) as {Key:string}[]
        return await this.deleteAssets({Bucket,Keys})

    }

}

