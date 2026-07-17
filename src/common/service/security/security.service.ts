import { ConfigService } from '@nestjs/config';
import { Injectable } from '@nestjs/common';
import { compare, hash } from "bcrypt"
import crypto from "node:crypto";
import { BadRequestException } from "@nestjs/common";



@Injectable()
export class SecurityService {
  constructor(private readonly configService:ConfigService) {}

  generateHash = async ({
    plaintext,
    salt = Number(this.configService.get<string>("SALT_ROUND")),
  }: {
    plaintext: string;
    salt?: number;
  }): Promise<string> => {
    return await hash(plaintext, salt);
  };

  compareHash = async ({
    plaintext,
    ciphertext,
  }: {
    plaintext: string;
    ciphertext: string;
  }): Promise<boolean> => {
    return await compare(plaintext, ciphertext);
  };

  generateEncryption = async (text: string): Promise<string> => {
    
    const iv = crypto.randomBytes(Number(this.configService.get<string>("IV_LENGTH"))); //32 BUFFER
    

    const ENC_SECRET_KEY = this.configService.get<string>("ENC_SECRET_KEY") as string
    console.log(ENC_SECRET_KEY);
    
    const cipher = crypto.createCipheriv('aes-256-cbc',ENC_SECRET_KEY, iv);

    let encryptedData = cipher.update(text, 'utf-8', 'hex'); //text=>utf-8 key=>hex

    encryptedData += cipher.final('hex');

    return `${iv.toString('hex')}:${encryptedData}`;
  };

  generateDecryption = async (encryptedData: string): Promise<string> => {
    const ENC_SECRET_KEY = this.configService.get<string>("ENC_SECRET_KEY") as string
    const [iv, encryptedText] = encryptedData.split(':') || ([] as string[]);
    if (!iv || !encryptedText) {
      throw new BadRequestException('Invalid encryption parts');
    }
    const binaryLikeIv = Buffer.from(iv, 'hex');

    const decipher = crypto.createDecipheriv(
      'aes-256-cbc',
      ENC_SECRET_KEY,
      binaryLikeIv,
    );

    let decryptedData = decipher.update(encryptedText, 'hex', 'utf-8');
    decryptedData += decipher.final('utf-8');

    return decryptedData;
  };
}
