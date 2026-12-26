import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TokenService } from '../service/token.service.js';
import { TokenTypeEnum } from '../enum/security.enum.js';
import { extractBearerToken } from '../utils/bearer.js';

export const preAuthenticationMiddleware = (
  tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
) => {
  return (
    req: Request & { tokenType: TokenTypeEnum },
    res: Response,
    next: NextFunction,
  ) => {
    try {
      const { authorization } = req.headers;

      if (!authorization) {
        next(new UnauthorizedException());
        return;
      }

      req.tokenType = tokenType;

      next();
    } catch (error) {
      next(error);
    }
  };
};

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
  constructor(private readonly tokenService: TokenService) {}
  async use(
    req: Request & { tokenType: TokenTypeEnum },
    res: Response,
    next: NextFunction,
  ) {
    try {
      const { authorization } = req.headers;
      if (!authorization) {
        throw new UnauthorizedException();
      }

      const { user, payload } = await this.tokenService.decodeToken({
        token: extractBearerToken(authorization) ?? '',
        tokenType: req.tokenType,
      });

      next();
    } catch (error) {
      next(error);
    }
  }
}
