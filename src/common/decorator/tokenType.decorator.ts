import { SetMetadata } from '@nestjs/common';
import { TokenTypeEnum } from '../enum/security.enum.js';

export const tokenTypeName = 'TokenType';

export const Token = function (
  tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS,
) {
  return SetMetadata(tokenTypeName, tokenType);
};
