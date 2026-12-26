import jwt, { JwtPayload } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { UserRepository } from '../repository/user.repository.js';
import { CacheService } from './cache.service.js';
import { RoleEnum } from '../enum/user.enum.js';
import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenTypeEnum } from '../enum/security.enum.js';
import { HUser } from '../../model/user.model.js';
import { toObjectId } from '../utils/objectId.js';
import { JwtService } from '@nestjs/jwt';
import { LoginResponseType } from '../entities/authentication.entities.js';

export type JwtPayloadType = JwtPayload & {
  sub: string;
  aud: number[];
  jti: string;
  iat: number;
};

export interface ITokenSignatures {
  access_signature: string;
  refresh_signature: string;
}

@Injectable()
export class TokenService {
  private readonly ACCESS_ADMIN_TOKEN_SIGNATURE: string;
  private readonly ACCESS_TOKEN_EXPIRES_IN: number;
  private readonly ACCESS_USER_TOKEN_SIGNATURE: string;
  private readonly JWT_ISSUER: string;
  private readonly REFRESH_ADMIN_TOKEN_SIGNATURE: string;
  private readonly REFRESH_TOKEN_EXPIRES_IN: number;
  private readonly REFRESH_USER_TOKEN_SIGNATURE: string;
  constructor(
    private readonly jwtService: JwtService,
    private readonly userRepository: UserRepository,
    private readonly cacheService: CacheService,
    private readonly confingService: ConfigService,
  ) {
    this.ACCESS_ADMIN_TOKEN_SIGNATURE = this.confingService.get<string>(
      'ACCESS_ADMIN_TOKEN_SIGNATURE',
    ) as string;

    this.ACCESS_TOKEN_EXPIRES_IN = Number(
      this.confingService.get<string>('ACCESS_TOKEN_EXPIRES_IN') as string,
    );

    this.ACCESS_USER_TOKEN_SIGNATURE = this.confingService.get<string>(
      'ACCESS_USER_TOKEN_SIGNATURE',
    ) as string;

    this.JWT_ISSUER = this.confingService.get<string>('JWT_ISSUER') as string;

    this.REFRESH_ADMIN_TOKEN_SIGNATURE = this.confingService.get<string>(
      'REFRESH_ADMIN_TOKEN_SIGNATURE',
    ) as string;

    this.REFRESH_TOKEN_EXPIRES_IN = Number(
      this.confingService.get<string>('REFRESH_TOKEN_EXPIRES_IN') as string,
    );

    this.REFRESH_USER_TOKEN_SIGNATURE = this.confingService.get<string>(
      'REFRESH_USER_TOKEN_SIGNATURE',
    ) as string;
  }

  userBaseKey({ userId }: { userId: string }): string {
    return `User::${userId}`;
  }

  userBaseRevokeTokenKey({ userId }: { userId: string }): string {
    return `${this.userBaseKey({ userId })}::Revoke_Token`;
  }

  userRevokeTokenKey({ userId, jti }: { userId: string; jti: string }): string {
    return `${this.userBaseRevokeTokenKey({ userId })}::${jti}`;
  }

  getTokenSignatures({
    role = RoleEnum.USER,
  }: {
    role: RoleEnum;
  }): ITokenSignatures {
    switch (role) {
      case RoleEnum.ADMIN:
        return {
          access_signature: this.ACCESS_ADMIN_TOKEN_SIGNATURE,
          refresh_signature: this.REFRESH_ADMIN_TOKEN_SIGNATURE,
        };
      case RoleEnum.USER:
        return {
          access_signature: this.ACCESS_USER_TOKEN_SIGNATURE,
          refresh_signature: this.REFRESH_USER_TOKEN_SIGNATURE,
        };

      default:
        throw new BadRequestException('Invalid role');
    }
  }

  getSignature({
    tokenType = TokenTypeEnum.ACCESS,
    role = RoleEnum.USER,
  }: {
    tokenType: TokenTypeEnum;
    role: RoleEnum;
  }): string {
    const signatures: ITokenSignatures = this.getTokenSignatures({ role });

    switch (tokenType) {
      case TokenTypeEnum.ACCESS:
        return signatures.access_signature;

      case TokenTypeEnum.REFRESH:
        return signatures.refresh_signature;

      default:
        throw new BadRequestException('Invalid token type');
    }
  }

  async generateToken({
    payload,
    options = {},
    secretKey = this.ACCESS_USER_TOKEN_SIGNATURE,
  }: {
    payload: JwtPayload;
    options?: jwt.SignOptions;
    secretKey: jwt.Secret | jwt.PrivateKey;
  }): Promise<string> {
    return await this.jwtService.signAsync(payload as JwtPayloadType, {
      secret: secretKey as jwt.Secret,
      ...options,
    });
  }

  async verifyToken({
    token,
    secretKey = this.ACCESS_USER_TOKEN_SIGNATURE,
    options = {},
  }: {
    token: string;
    secretKey: jwt.Secret | jwt.PublicKey;
    options?: jwt.VerifyOptions;
  }): Promise<JwtPayloadType> {
    try {
      return await this.jwtService.verifyAsync(token, {
        secret: secretKey as jwt.Secret,
        issuer: this.JWT_ISSUER,
        audience: [RoleEnum.USER.toString(), RoleEnum.ADMIN.toString()],
        ...options,
      });
    } catch (error) {
      console.log({ error });
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async decodeToken({
    token,
    tokenType = TokenTypeEnum.ACCESS,
    role = RoleEnum.USER,
  }: {
    token: string;
    tokenType?: TokenTypeEnum;
    role?: RoleEnum;
  }): Promise<{ payload: JwtPayloadType; user: HUser }> {
    // Read the role from the token so ADMIN tokens are verified with the ADMIN secret.
    // The signature check below still guarantees the token is genuine.
    const unverified = this.jwtService.decode<{ role?: RoleEnum }>(token);

    const secretKey: string = this.getSignature({
      tokenType,
      role: unverified?.role ?? role,
    });

    const payload = await this.verifyToken({
      token,
      secretKey,
    });

    if (!payload.sub) {
      throw new BadRequestException('Missing token payload');
    }

    if (
      await this.cacheService.exists({
        key: this.userRevokeTokenKey({
          userId: payload.sub,
          jti: payload.jti,
        }),
      })
    ) {
      throw new UnauthorizedException('Expired login credentials');
    }

    const user = await this.userRepository.findById({
      id: toObjectId(payload.sub),
    });

    if (!user) {
      throw new NotFoundException('Invalid user');
    }

    if ((user.changeCredentialsTime?.getTime() ?? 0) > payload.iat * 1000) {
      throw new UnauthorizedException('Expired login credentials');
    }

    return { payload, user };
  }

  async createLoginCredentials({
    user,
    issuer,
    options = {},
  }: {
    user: HUser;
    issuer: string;
    options?: jwt.SignOptions;
  }): Promise<LoginResponseType> {
    const { access_signature, refresh_signature } = this.getTokenSignatures({
      role: user.role,
    });
    const jwtid = randomUUID();

    const access_token = await this.generateToken({
      payload: { sub: user._id.toHexString(), role: user.role },
      secretKey: access_signature,
      options: {
        ...options,
        expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
        issuer,
        audience: [user.role?.toString()],
        jwtid,
      },
    });

    const refresh_token = await this.generateToken({
      payload: { sub: user._id.toHexString(), role: user.role },
      secretKey: refresh_signature,
      options: {
        ...options,
        expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
        issuer,
        audience: [user.role?.toString()],
        jwtid,
      },
    });

    return { access_token, refresh_token };
  }

  async createRevokeToken({
    payload,
  }: {
    payload: JwtPayloadType;
  }): Promise<void> {
    // Remaining lifetime = refresh lifetime minus time already used
    const consumedTime = Math.ceil(Date.now() / 1000) - payload.iat;
    const ttl = this.REFRESH_TOKEN_EXPIRES_IN - consumedTime;

    if (ttl <= 0) return;

    // SET IN REDIS
    await this.cacheService.set({
      key: this.userRevokeTokenKey({
        userId: payload.sub,
        jti: payload.jti,
      }),
      value: payload.jti,
      ttl,
    });

    return;
  }
}
