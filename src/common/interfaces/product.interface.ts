import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { IBrand } from "./Brand.interface";
import { ICategory } from "./category.interface";

export interface IProduct {
    name:string;
    description:string;
    slug:string;
    image:string;
    gallery?:string[];
    stock:number;
    rating?:number;
    originalPrice:number;
    salePrice:number;
    discountPercent:number;
    finalPrice:number;

    categoryId:Types.ObjectId | ICategory;
    brandId:Types.ObjectId | IBrand;

    productId:string;

    createdBy:Types.ObjectId | IUser;
    updatedBy?:Types.ObjectId | IUser;
    notifyUsers?:Types.ObjectId[] | IUser[];

    createdAt?:Date;
    updatedAt?:Date;
    deletedAt?:Date;
    restoredAt?:Date;
    

}