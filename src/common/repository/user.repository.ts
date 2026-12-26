import { Injectable } from '@nestjs/common';
import { IUser } from '../interface/user.interface.js';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../../model/user.model.js';
import { Model } from 'mongoose';
import { DatabaseRepository } from './base.repository.js';

@Injectable()
export class UserRepository extends DatabaseRepository<IUser> {
  constructor(
    @InjectModel(User.name) protected readonly userModel: Model<IUser>,
  ) {
    super(userModel);
  }
}
