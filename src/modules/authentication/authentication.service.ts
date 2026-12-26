import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { IUser } from '../../common/interface/user.interface.js';
import {
  ConfirmEmailDto,
  LoginBodyDto,
  ResendEmailOtpDto,
  SignupBodyDto,
} from './dto/authentication.dto.js';
import { UserRepository } from '../../common/repository/user.repository.js';
import { ProviderEnum } from '../../common/enum/user.enum.js';
import { SecurityService } from '../../common/module/security.service.js';
import { CacheService } from '../../common/service/cache.service.js';
import { EmailService } from '../../common/service/email.service.js';
import { HUser } from '../../model/user.model.js';
import {
  EmailSubjectEnum,
  EmailTitleEnum,
} from '../../common/enum/email.enum.js';
import { emailEvent } from '../../common/event/email.event.js';
import { createOtp } from '../../common/utils/otp.js';
import { TokenService } from '../../common/service/token.service.js';
import { LoginResponseType } from '../../common/entities/authentication.entities.js';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly tokenService: TokenService,

    private readonly cacheService: CacheService,
    private readonly emailService: EmailService,
  ) {}

  async sendEmailOtp({
    email,
    subject,
    title,
    expiresIn = 120,
    maxTrials = 3,
    blockInSeconds = 300,
  }: {
    email: string;
    subject: EmailSubjectEnum;
    title?: EmailTitleEnum;
    expiresIn?: number;
    maxTrials?: number;
    blockInSeconds?: number;
  }) {
    try {
      const existOtp_TTL = await this.cacheService.ttl({
        key: this.emailService.userEmailKey({ email, subject }),
      });

      if (existOtp_TTL > 0) {
        throw new ConflictException(
          `Sorry we cannot create new OTP while existing one still valid. Please try again later after ${existOtp_TTL}s`,
        );
      }

      const oldTrials =
        (await this.cacheService.get({
          key: this.emailService.userEmailTrialsKey({ email, subject }),
        })) ?? 0;

      if (oldTrials >= maxTrials) {
        throw new BadRequestException(
          `Max OTP trials have been reached, please try again after ${await this.cacheService.ttl({ key: this.emailService.userEmailTrialsKey({ email, subject }) })}s`,
        );
      }

      const code = createOtp();

      await this.cacheService.set({
        key: this.emailService.userEmailKey({ email, subject }),
        value: await this.securityService.hash(code.toString()),
        ttl: expiresIn,
      });

      const currentTrials = await this.cacheService.incBy({
        key: this.emailService.userEmailTrialsKey({ email, subject }),
      });

      if (currentTrials === maxTrials) {
        await this.cacheService.expire({
          key: this.emailService.userEmailTrialsKey({ email, subject }),
          ttl: blockInSeconds,
        });
      }

      emailEvent.emit('sendEmail', () => {
        this.emailService.sendEmail({
          to: [email],
          subject,
          html: this.emailService.sendEmailTemplate({
            subject,
            code: code.toString(),
            title: title ?? subject,
            expiresIn,
          }),
        });
      });

      return 'OTP sent to your email, please check your email and verify the OTP';
    } catch (error) {
      throw error;
    }
  }

  async signup({
    username,
    email,
    password,
    phone,
  }: SignupBodyDto): Promise<IUser> {
    try {
      const duplicatedUser = await this.userRepository.findOne({
        filter: { email },
      });

      if (duplicatedUser) {
        throw new ConflictException('Email already Exists');
      }

      const user: HUser = await this.userRepository.createOne({
        data: {
          username,
          email,
          password,
          phone,
        },
        options: {
          validateBeforeSave: true,
        },
      });

      const message = await this.sendEmailOtp({
        email,
        subject: EmailSubjectEnum.CONFIRM_EMAIL,
        title: EmailTitleEnum.CONFIRM_EMAIL,
      });

      return user.toJSON();
    } catch (error) {
      throw error;
    }
  }

  async resendEmailOtp({
    email,
    subject,
    title,
  }: ResendEmailOtpDto): Promise<string> {
    try {
      const user = await this.userRepository.findOne({
        filter: {
          email,
          provider: ProviderEnum.SYSTEM,
          // confirmEmail: { $exists: false },
        },
      });

      if (!user) {
        throw new NotFoundException('Invalid account');
      }

      return await this.sendEmailOtp({
        email,
        subject,
        title,
      });
    } catch (error) {
      throw error;
    }
  }

  async confirmEmail({ otp, email }: ConfirmEmailDto): Promise<string> {
    try {
      const user = await this.userRepository.findOne({
        filter: {
          email,
          provider: ProviderEnum.SYSTEM,
          confirmEmail: { $exists: false },
        },
      });

      if (!user) {
        throw new NotFoundException('Invalid account');
      }

      const hashOtp = await this.cacheService.get({
        key: this.emailService.userEmailKey({
          email,
          subject: EmailSubjectEnum.CONFIRM_EMAIL,
        }),
      });

      if (!hashOtp || !(await this.securityService.compare(otp, hashOtp))) {
        throw new ConflictException('Invalid OTP');
      }

      user.confirmEmail = new Date();
      await user.save();
      await this.cacheService.del({
        keys: await this.cacheService.keys({
          prefix: this.emailService.userEmailKey({
            email,
            subject: EmailSubjectEnum.CONFIRM_EMAIL,
          }),
        }),
      });
      return 'Email confirmed successfully';
    } catch (error) {
      throw error;
    }
  }

  async login(
    { email, password }: LoginBodyDto,
    { issuer }: { issuer: string },
  ): Promise<LoginResponseType | string> {
    try {
      const user = await this.userRepository.findOne({
        filter: {
          email,
          provider: ProviderEnum.SYSTEM,
          // confirmEmail: { $exists: true },
        },
      });

      if (!user) {
        throw new NotFoundException('Invalid email or password');
      }

      const match = await this.securityService.compare(password, user.password);

      if (!match) {
        throw new NotFoundException('Invalid email or password');
      }

      if (user.isTwoStepVerificationEnabled) {
        return await this.sendEmailOtp({
          email,
          subject: EmailSubjectEnum.LOGIN_CONFIRMATION,
          title: EmailTitleEnum.LOGIN_CONFIRMATION,
        });
      }

      // await this.pushNotificationService.sendNotifications({
      //   tokens: await this.pushNotificationService.getFCMs({
      //     userId: user._id,
      //   }),
      //   notificationType: NotificationTypeEnum.SECURITY_ALERT,
      // });

      // if (FCM) {
      //   await this.pushNotificationService.addFCM({ userId: user._id, FCM });
      // }

      return this.tokenService.createLoginCredentials({ user, issuer });
    } catch (error) {
      throw error;
    }
  }
}
