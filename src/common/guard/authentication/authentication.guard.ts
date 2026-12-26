import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '../../service/token.service.js';
import { IAuthRequest } from '../../interface/auth.interface.js';
import { Reflector } from '@nestjs/core';
import { TokenTypeEnum } from '../../enum/security.enum.js';
import { tokenTypeName } from '../../decorator/tokenType.decorator.js';
import { extractBearerToken } from '../../utils/bearer.js';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const tokenType =
      this.reflector.getAllAndOverride<TokenTypeEnum>(tokenTypeName, [
        context.getHandler(),
        context.getClass(),
      ]) ?? TokenTypeEnum.ACCESS;

    const req = context.switchToHttp().getRequest<IAuthRequest>();

    // Strip the "Bearer " prefix: the raw header is not a JWT.
    const token = extractBearerToken(req.headers.authorization);

    if (!token) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    try {
      const { user, payload } = await this.tokenService.decodeToken({
        token,
        tokenType,
      });

      req.user = user;
      req.payload = payload;
      return true;
    } catch {
      // 401 (not Nest's default 403) when the token is bad or expired
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
