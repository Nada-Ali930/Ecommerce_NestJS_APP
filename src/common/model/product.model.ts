import { MongooseModule, Prop, Schema, SchemaFactory} from '@nestjs/mongoose';
import { IBrand, ICategory, IProduct, IUser } from '../interfaces';
import { HydratedDocument, Types } from 'mongoose';
import { generateSlug } from '../utils';

export type HProductDocument = HydratedDocument<IProduct>;

@Schema({
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
  strict: true,
  strictQuery: true,
})
export class Product implements IProduct {
  @Prop({ type: String, required: true ,minLength:2,maxLength:50})
  name!: string;

  @Prop({ type: String, required: true ,minLength:2,maxLength:50000})
  description!: string;

  @Prop({ type: String, required: true })
  image!: string;

  @Prop({ type: String})
  slug!: string;

  @Prop({ type: String,required:true})
  productId!: string;

  @Prop({ type:[ String] })
  gallery?: string[];

  @Prop({ type: Types.ObjectId , ref: "Brand" ,required:true})
  brandId!: Types.ObjectId | IBrand;
  
  @Prop({ type: Types.ObjectId , ref: "Category" ,required:true})
  categoryId!: Types.ObjectId | ICategory;

  @Prop({ type: Number ,required:true,min:0})
  originalPrice!: number;

  @Prop({ type: Number,required:true,min:0})
  salePrice!: number;

  @Prop({ type: Number,default:0,min:0,max:100})
  discountPercent!: number;

  @Prop({ type: Number,required:true,min:0})
  finalPrice!: number;

  @Prop({ type: Number , min:0 , max:5})
  rating?: number | undefined;

  @Prop({ type: Number , required:true , min:0})
  stock!: number;



  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;

   @Prop({ type: Types.ObjectId , ref: "User" })
  updatedBy?:Types.ObjectId | IUser;


  @Prop({ type: Types.ObjectId , ref: "User" ,required:true})
  createdBy!:Types.ObjectId | IUser;

  @Prop({ type: Types.ObjectId , ref: "User" })
  notifyUsers?:Types.ObjectId[] | IUser[] | undefined;

}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.pre('save', function () {
  console.log('hello from pre save one');
});
// export const UserModel = MongooseModule.forFeature([{name:User.name,schema:userSchema}])
export const ProductModel = MongooseModule.forFeatureAsync([
  {
    name: Product.name,
    useFactory: () => {

      ProductSchema.pre('save', async function (this: HydratedDocument<IProduct> & { wasNew: boolean }) {
          if (this.isModified("name")) {
            this.slug = generateSlug(this.name)
          }
        },
      );

      ProductSchema.pre(['findOne', 'find'], function () {
        const query = this.getQuery();

        if (query.paranoId === false) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ ...query, deletedAt: { $exists: false } });
        }
      });

      ProductSchema.pre(['updateOne', 'findOneAndUpdate'], function () {
        const update = this.getUpdate() as HydratedDocument<IProduct>;
        if (update.deletedAt) {
          this.setUpdate({ ...update, $unset: { restoredAt: 1 } });
        }
        if (update.restoredAt) {
          this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } });
          this.setUpdate({ ...update, $unset: { deletedAt: 1 } });
        }

        const query = this.getQuery();

        if (query.paranoId === false) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ deletedAt: { $exists: false }, ...query });
        }
      });

      ProductSchema.pre(['deleteOne', 'findOneAndDelete'], function () {
        const query = this.getQuery();
        if (query.force === true) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ deletedAt: { $exists: true }, ...query });
        }
      });

      ProductSchema.pre('validate',function(){
      })
      ProductSchema.post('validate',function(){
      })
      return ProductSchema;
    },
  },
]);
