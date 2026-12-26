import mongoose from 'mongoose';

export type LoginResponseType =
  | {
      access_token: string;
      refresh_token: string;
    }
  | undefined;

export type SignupResponseType = {
  _id: mongoose.Types.ObjectId;
  username: string;
  image: string | null;
};
