import { Controller, Get, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { AuthenticationGuard } from '../../common/guard/authentication/authentication.guard.js';
import { TokenTypeEnum } from '../../common/enum/security.enum.js';
import { Token } from '../../common/decorator/tokenType.decorator.js';
import { type IAuthRequest } from '../../common/interface/auth.interface.js';
import { User } from '../../common/decorator/user.decorator.js';
import { type HUser } from '../../model/user.model.js';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Token(TokenTypeEnum.ACCESS)
  @UseGuards(AuthenticationGuard)
  @Get()
  async profile(
    // @Req() { user, payload }: IAuthRequest
    @User() user: HUser,
  ) {
    return { message: 'Done', user };
  }
}
