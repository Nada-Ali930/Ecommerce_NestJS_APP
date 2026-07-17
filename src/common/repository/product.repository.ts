import { InjectModel } from "@nestjs/mongoose";
import { IProduct } from "../interfaces";
import { Product} from "../model";
import { DatabaseRepository } from "./base.repository";
import { Model } from "mongoose";
import { Injectable } from "@nestjs/common";

@Injectable()
export class ProductRepository extends DatabaseRepository<IProduct>{
    constructor(@InjectModel(Product.name) protected readonly model:Model<IProduct> ){
        super(model)
    }
}