import { MiddlewareConsumer, Module } from '@nestjs/common';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';
import {
  AuthenticationMiddleware,
  preAuthenticationMiddleware,
} from '../../common/middleware/authentication.middleware.js';
import { AuthenticationModule } from '../authentication/authentication.module.js';

@Module({
  imports: [AuthenticationModule],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(preAuthenticationMiddleware()).forRoutes(UserController);
  }
}
