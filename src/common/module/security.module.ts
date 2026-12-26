import { Module } from '@nestjs/common';
import { SecurityService } from './security.service.js';

@Module({
  imports: [],
  controllers: [],
  providers: [SecurityService],
  exports: [SecurityService],
})
export class SecurityModule {}
