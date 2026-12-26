import { Injectable } from '@nestjs/common';
import { serverResponse } from './server.response.format.js';

@Injectable()
export class AppService {
  getHello(): string {
    return serverResponse;
  }
}
