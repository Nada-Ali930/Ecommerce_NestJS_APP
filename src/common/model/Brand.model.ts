import { MongooseModule, Prop, Schema, SchemaFactory} from '@nestjs/mongoose';
import { IBrand, IUser } from '../interfaces';
import { HydratedDocument, Types } from 'mongoose';
import { generateSlug } from '../utils';

export type HBrandDocument = HydratedDocument<IBrand>;

@Schema({
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
  strict: true,
  strictQuery: true,
})
export class Brand implements IBrand {
  @Prop({ type: String, required: true ,unique:true,minLength:2,maxLength:50})
  name!: string;

  @Prop({ type: String, required: true })
  image!: string;

  @Prop({ type: String})
  slug!: string;


  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;


  @Prop({ type: Types.ObjectId , ref: "User" ,required:true})
  createdBy!:Types.ObjectId | IUser;

  @Prop({ type: Types.ObjectId , ref: "User" })
  updatedBy?:Types.ObjectId | IUser;

}

export const BrandSchema = SchemaFactory.createForClass(Brand);
BrandSchema.pre('save', function () {
  console.log('hello from pre save one');
});
// export const UserModel = MongooseModule.forFeature([{name:User.name,schema:userSchema}])
export const BrandModel = MongooseModule.forFeatureAsync([
  {
    name: Brand.name,
    useFactory: () => {

      BrandSchema.pre('save', async function (this: HydratedDocument<IBrand> & { wasNew: boolean }) {
          if (this.isModified("name")) {
            this.slug = generateSlug(this.name)
          }
        },
      );

      BrandSchema.pre(['findOne', 'find'], function () {
        const query = this.getQuery();

        if (query.paranoId === false) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ ...query, deletedAt: { $exists: false } });
        }
      });

      BrandSchema.pre(['updateOne', 'findOneAndUpdate'], function () {
        const update = this.getUpdate() as HydratedDocument<IBrand>;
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

      BrandSchema.pre(['deleteOne', 'findOneAndDelete'], function () {
        const query = this.getQuery();
        if (query.force === true) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ deletedAt: { $exists: true }, ...query });
        }
      });

      BrandSchema.pre('validate',function(){
      })
      BrandSchema.post('validate',function(){
      })
      return BrandSchema;
    },
  },
]);
