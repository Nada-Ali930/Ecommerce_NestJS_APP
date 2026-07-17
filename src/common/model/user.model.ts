import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { IUser } from '../interfaces';
import { GenderEnum, LanguageEnum, ProviderEnum, RoleEnum } from '../enum';
import { HydratedDocument } from 'mongoose';
import { BadRequestException } from '@nestjs/common';
import { SecurityModule } from '../service/security/security.module';
import { SecurityService } from '../service/security/security.service';

export type HUserDocument = HydratedDocument<IUser>;
@Schema({
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
  strict: true,
  strictQuery: true,
})
export class User implements IUser {
  @Prop({ type: String, required: true })
  firstName!: string;

  @Prop({ type: String, required: true })
  lastName!: string;

  @Virtual({
    set: function (this: HUserDocument, value: string) {
      const [firstName, lastName] = value.split(' ') || [];
      this.set({ firstName, lastName });
    },
    get: function (this: any) {
      return `${this.firstName} ${this.lastName}`;
    },
  })
  username?: string | undefined;

  @Prop({ type: String, required: true, unique: true })
  email!: string;

  @Prop({ type: String, required:function(this:HUserDocument){return this.provider == ProviderEnum.System} })
  password!: string;

  @Prop({ type: String })
  phone?: string;

  @Prop({ type: String })
  profilePicture?: string;

  @Prop({ type: [String] })
  profileCoverPictures?: string[];

  @Prop({ type: Date })
  DOB?: Date;

  @Prop({ type: Date })
  confirmEmail?: Date;

  @Prop({ type: String,enum:LanguageEnum,default:LanguageEnum.Ar })
  lang!: LanguageEnum;

  @Prop({ type: Date })
  deletedAt?: Date;

  @Prop({ type: Date })
  restoredAt?: Date;

  @Prop({ type: Date })
  changeCredentialTime?: Date;

  @Prop({ type: Number, enum: GenderEnum, default: GenderEnum.Male })
  gender!: GenderEnum;

  @Prop({ type: Number, enum: RoleEnum, default: RoleEnum.User })
  role!: RoleEnum;

  @Prop({ type: Number, enum: ProviderEnum, default: ProviderEnum.System })
  provider!: ProviderEnum;
}

export const userSchema = SchemaFactory.createForClass(User);
userSchema.pre('save', function () {
  console.log('hello from pre save one');
});
// export const UserModel = MongooseModule.forFeature([{name:User.name,schema:userSchema}])
export const UserModel = MongooseModule.forFeatureAsync([
  {
    name: User.name,
    imports:[SecurityModule],
    useFactory: (securityService:SecurityService) => {

      userSchema.pre('save', async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {
          this.wasNew = this.isNew;
          if (this.isModified('password')) {
            this.password = await securityService.generateHash({ plaintext: this.password });
          }
          if (this.phone && this.isModified('phone')) {
            this.phone = await securityService.generateEncryption(this.phone);
          }
        },
      );

      userSchema.pre(['findOne', 'find'], function () {
        const query = this.getQuery();

        if (query.paranoId === false) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ ...query, deletedAt: { $exists: false } });
        }
      });

      userSchema.pre(['updateOne', 'findOneAndUpdate'], function () {
        const update = this.getUpdate() as HydratedDocument<IUser>;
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

      userSchema.pre(['deleteOne', 'findOneAndDelete'], function () {
        const query = this.getQuery();
        if (query.force === true) {
          this.setQuery({ ...query });
        } else {
          this.setQuery({ deletedAt: { $exists: true }, ...query });
        }
      });

      userSchema.pre('validate',function(){
         if(this.password&&this.provider == ProviderEnum.Google){
            throw new BadRequestException('Google Account cannot hold password')
         }
      })
      userSchema.post('validate',function(){

      })
      return userSchema;
    },
    inject:[SecurityService]
  },
]);
