import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service.js';
import {
  ConfirmEmailDto,
  LoginBodyDto,
  ResendEmailOtpDto,
  SignupBodyDto,
} from './dto/authentication.dto.js';
import { getIssuer } from '../../common/utils/issuer.js';
import { type Request } from 'express';

@UsePipes(
  new ValidationPipe({
    transform: true, 
    whitelist: true, 
    forbidNonWhitelisted: true, 
    stopAtFirstError: true,
  }),
)
@Controller('/auth')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() body: LoginBodyDto, @Req() req: Request) {
    const data = await this.authenticationService.login(body, {
      issuer: getIssuer(req),
    });
    return { data };
  }

  @Post('/signup')
  async signup(@Body() body: SignupBodyDto) {
    const data = await this.authenticationService.signup(body);
    return { message: 'signup done', data };
  }

  @Patch('/confirm-email')
  async confirmEmail(@Body() body: ConfirmEmailDto) {
    const data = await this.authenticationService.confirmEmail(body);
    return { message: 'Email confirmed', data };
  }

  @Patch('/resend-email-otp')
  async resendEmailOtp(@Body() body: ResendEmailOtpDto) {
    const data = await this.authenticationService.resendEmailOtp(body);
    return { message: 'Email OTP resent', data };
  }
}
