import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPhoneNumber,
  IsPositive,
  IsStrongPassword,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidatorConstraint,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { IsMatch } from '../../../common/decorator/match.decorator.js';
import {
  EmailSubjectEnum,
  EmailTitleEnum,
} from '../../../common/enum/email.enum.js';

@ValidatorConstraint({ name: 'CompareConstraintName', async: false })
export class LoginBodyDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsStrongPassword(
    { minUppercase: 2 },
    { message: 'Password is not strong enough' },
  )
  password: string;
}

export class SignupBodyDto extends LoginBodyDto {
  @Length(5, 52, {
    message: 'Username must be greater than 5 and less than 52',
  })
  @IsNotEmpty()
  username: string;

  @IsPhoneNumber()
  phone?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(28)
  @Max(150)
  @IsOptional()
  age?: number;

  @Transform(({ value }: { value: string }) => {
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
    return value;
  })
  @IsBoolean()
  isAdmin: string;

  @ValidateIf((value) => value.password)
  @IsMatch('password')
  confirmPassword: string;
}

export class SignupQueryDto {
  @Type(() => Number)
  @Min(1)
  @IsPositive()
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @Min(1)
  @IsPositive()
  @IsOptional()
  limit?: number;
}

export class LoginQueryDto extends SignupQueryDto { }

export class ConfirmEmailDto {
  @IsEmail()
  email: string;

  @Matches(/^\d{6}$/)
  otp: string;
}

export class ResendEmailOtpDto {
  @IsEmail()
  email: string;

  @IsEnum(EmailSubjectEnum)
  subject: EmailSubjectEnum;

  @IsEnum(EmailTitleEnum)
  title: EmailTitleEnum;
}