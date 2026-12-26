import { Request } from 'express';
import { HUser } from '../../model/user.model.js';
import { JwtPayloadType } from '../service/token.service.js';

export interface IAuthRequest extends Request {
  user: HUser;
  payload: JwtPayloadType;
}

// export interface IAuthSocket extends Socket {
//   data: IAuth;
// }
