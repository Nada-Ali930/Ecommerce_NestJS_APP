import { MongooseModule, Prop, Schema, SchemaFactory} from '@nestjs/mongoose';
import { IBrand, ICategory, IUser } from '../interfaces';
import { HydratedDocument, Types } from 'mongoose';
import { generateSlug } from '../utils';

export type HCategoryDocument = HydratedDocument<ICategory>;

@Schema({
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
  strict: true,
  strictQuery: true,
})
export class Category implements ICategory {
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


  @Prop({ type: Types.ObjectId , ref: "Brand"})
  brandIds?:Types.ObjectId[] | IBrand[] | undefined;

  @Prop({ type: Types.ObjectId , ref: "User" ,required:true})
  createdBy!:Types.ObjectId | IUser;

  @Prop({ type: Types.ObjectId , ref: "User" })
  updatedBy?:Types.ObjectId | IUser;

}

export const CategorySchema = SchemaFactory.createForClass(Category);
CategorySchema.pre('save', function () {
  console.log('hello from pre save one');
});
// export const UserModel = MongooseModule.forFeature([{name:User.name,schema:userSchema}])
export const CategoryModel = MongooseModule.forFeatureAsync([
  {
    name: Category.name,
    useFactory: () => {

      CategorySchema.pre('save', async function (this: HydratedDocument<ICategory> & { wasNew: boolean }) {
          if (this.isModified("name")) {
            this.slug = generateSlug(this.name)
          }
        },
      );

      CategorySchema.pre(['findOne', 'find'], function () {
        const query = this.getQuery();

        if (query.paranoId === false) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ ...query, deletedAt: { $exists: false } });
        }
      });

      CategorySchema.pre(['updateOne', 'findOneAndUpdate'], function () {
        const update = this.getUpdate() as HydratedDocument<ICategory>;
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

      CategorySchema.pre(['deleteOne', 'findOneAndDelete'], function () {
        const query = this.getQuery();
        if (query.force === true) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ deletedAt: { $exists: true }, ...query });
        }
      });

      CategorySchema.pre('validate',function(){
      })
      CategorySchema.post('validate',function(){
      })
      return CategorySchema;
    },
  },
]);
