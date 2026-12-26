import { Module } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller.js';
import { AuthenticationService } from './authentication.service.js';
import { UserModel } from '../../model/user.model.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { SecurityModule } from '../../common/module/security.module.js';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { CacheService } from '../../common/service/cache.service.js';
import { EmailService } from '../../common/service/email.service.js';
import { TokenService } from '../../common/service/token.service.js';
import { JwtService } from '@nestjs/jwt';
import { SecurityService } from '../../common/module/security.service.js';

@Module({
  imports: [UserModel, SecurityModule],
  controllers: [AuthenticationController],
  providers: [
    {
      provide: 'REDIS_CLIENT',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const url = configService.get<string>('REDIS_URI');
        if (!url) {
          throw new Error('REDIS_URI is missing. Check your .env file.');
        }

        const client = createClient({ url });

        client.on('error', (err) => console.error('Redis Client Error', err));

        await client.connect();

        console.log(`Redis Connected`);

        return client;
      },
    },
    CacheService,
    AuthenticationService,
    TokenService,
    SecurityService,
    JwtService,
    UserRepository,
    EmailService,
  ],
  exports: [
    'REDIS_CLIENT',
    CacheService,
    TokenService,
    SecurityService,
    JwtService,
    UserRepository,
    EmailService,
  ],
})
export class AuthenticationModule {}
