import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from "../enum";

export interface IUser {
    firstName:string;
    lastName:string;
    username?:string;
    email:string;
    password:string;
    
    lang:LanguageEnum;

    phone?:string;
    profilePicture?:string;
    profileCoverPictures?:string[];

    gender:GenderEnum;
    role:RoleEnum;
    provider:ProviderEnum;


    changeCredentialTime?:Date;
    DOB?:Date;
    confirmEmail?:Date;
    
    createdAt?:Date;
    updatedAt?:Date;
    deletedAt?:Date;
    restoredAt?:Date;
    


}