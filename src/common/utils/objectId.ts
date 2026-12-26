import mongoose from "mongoose";
// import { idType } from "../types";

export const toObjectId = (id: string): mongoose.Types.ObjectId => {
  return mongoose.Types.ObjectId.createFromHexString(id);
};
