import {
  MongooseModule,
  Prop,
  Schema,
  SchemaFactory,
  Virtual,
} from '@nestjs/mongoose';
import { IUser } from '../common/interface/user.interface.js';
import {
  AccountStatusEnum,
  GenderEnum,
  ProviderEnum,
  RoleEnum,
} from '../common/enum/user.enum.js';
import mongoose, { HydratedDocument } from 'mongoose';
import { SecurityService } from '../common/module/security.service.js';
import { SecurityModule } from '../common/module/security.module.js';

@Schema({
  timestamps: true,
  toObject: { virtuals: true },
  toJSON: { virtuals: true },
  strict: true,
  strictQuery: true,
  autoIndex: true,
  id: false,
})
export class User implements IUser {
  @Prop({
    type: String,
    minLength: 2,
    maxLength: 25,
    required: true,
  })
  firstName: string;

  @Prop({
    type: String,
    minLength: 2,
    maxLength: 25,
    required: true,
  })
  lastName: string;

  @Virtual({
    set: function (this: IUser, username: string) {
      const [firstName, lastName] = username.split(' ') || [];
      this.firstName = firstName;
      this.lastName = lastName;
    },

    get: function (this: IUser) {
      return `${this.firstName} ${this.lastName}`;
    },
  })
  username?: string | undefined;

  @Prop({
    type: String,
    required: true,
    unique: true,
  })
  email: string;

  @Prop({
    type: String,
    required: function (this: IUser): boolean {
      return this.provider === ProviderEnum.SYSTEM;
    },
  })
  password: string;

  @Prop({ type: String, default: null })
  phone?: string;

  @Prop({
    type: Date,
  })
  DOB?: Date;

  @Prop({
    type: Date,
  })
  confirmEmail: Date;

  @Prop({ type: String, default: null })
  image: string;

  @Prop({
    type: Date,
  })
  changeCredentialsTime: Date;

  @Prop({ type: Boolean, default: false })
  isTwoStepVerificationEnabled: boolean;

  @Prop({
    type: Number,
    enum: GenderEnum,
    default: GenderEnum.MALE,
  })
  gender: GenderEnum;

  @Prop({
    type: Number,
    enum: RoleEnum,
    default: RoleEnum.USER,
  })
  role: RoleEnum;

  @Prop({
    type: Number,
    enum: ProviderEnum,
    default: ProviderEnum.SYSTEM,
  })
  provider: ProviderEnum;

  @Prop({
    type: Number,
    enum: AccountStatusEnum,
    default: AccountStatusEnum.ACTIVE,
  })
  status: AccountStatusEnum;

  @Prop({
    type: Date,
  })
  changeStatusAt: Date;
}

const userSchema = SchemaFactory.createForClass(User);

export type HUser = HydratedDocument<IUser>;

// export const UserModel = MongooseModule.forFeature([
//   { name: User.name, schema: userSchema },
// ]);

export const UserModel = MongooseModule.forFeatureAsync([
  {
    name: User.name,
    imports: [SecurityModule],
    inject: [SecurityService],
    useFactory: (securityService: SecurityService) => {
      const schema = userSchema;

      schema.pre('validate', function () {
        if (this.provider === ProviderEnum.GOOGLE && this.password) {
          throw new Error('Google account cannot hold password');
        }
      });

      schema.pre('save', async function (this: HUser & { wasNew: boolean }) {
        this.wasNew = this.isNew;

        if (this.isModified('password')) {
          this.password = await securityService.hash(this.password);
        }

        if (this.phone && this.isModified('phone')) {
          this.phone = await securityService.encrypt(this.phone);
        }
      });

      // schema.post('save', async function (doc) {
      //   const wasNewUser = (this as HUser & { wasNew: boolean }).wasNew;
      //   if (wasNewUser) {
      //     await sendEmail({
      //       to: [APP_EMAIL],
      //       subject: 'New User',
      //       text: `${doc.firstName} ${doc.lastName} has registered with email: ${doc.email}`,
      //     });
      //   }
      // });

      schema.pre(['findOne', 'find', 'countDocuments'], function () {
        const query = this.getFilter();

        if (query.paranoid !== false) {
          this.setQuery({
            ...query,
            status: { $ne: AccountStatusEnum.ARCIVE },
          });
        }
      });

      schema.pre(['updateOne', 'updateMany', 'findOneAndUpdate'], function () {
        const query = this.getFilter();
        const update = this.getUpdate() as mongoose.UpdateQuery<HUser>;

        if (update.status) {
          if (update.status === AccountStatusEnum.ARCIVE) {
            this.setQuery({
              ...query,
              status: { $ne: AccountStatusEnum.ARCIVE },
            });
          } else if (update.status === AccountStatusEnum.ACTIVE) {
            this.setQuery({
              ...query,
              status: { $ne: AccountStatusEnum.ACTIVE },
            });
          }
        }

        if (!update.status && query.paranoid !== false) {
          this.setQuery({
            ...query,
            status: { $ne: AccountStatusEnum.ARCIVE },
          });
        }

        this.setUpdate({
          ...update,
          ...(update.status ? { changeStatusAt: new Date() } : {}),
        });
      });

      userSchema.pre(
        ['deleteOne', 'deleteMany', 'findOneAndDelete'],
        function () {
          const query = this.getFilter();

          if (query.force !== true) {
            this.setQuery({
              ...query,
              status: { $eq: AccountStatusEnum.ARCIVE },
            });
          }
        },
      );

      return schema;
    },
  },
]);