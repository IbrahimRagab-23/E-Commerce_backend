import mongoose from 'mongoose';
import {
  AccountPrivacyEnum,
  AccountStatusEnum,
  GenderEnum,
  ProviderEnum,
  RoleEnum,
} from '../enum/user.enum.js';

export interface IUser {
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  password: string;
  gender: GenderEnum;
  role: RoleEnum;
  provider?: ProviderEnum;
  status?: AccountStatusEnum;
  changeStatusAt?: Date;
  phone?: string;
  DOB?: Date;
  confirmEmail?: Date;
  image?: string | null;
  changeCredentialsTime?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  isTwoStepVerificationEnabled: Boolean;
}
