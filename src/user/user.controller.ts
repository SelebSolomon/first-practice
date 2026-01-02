import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginUserDto } from './dto/login-user.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('signup')
  async createUser(@Body() createUserDto: CreateUserDto) {
    return this.userService.createUser(createUserDto);
  }

  @Post('login')
  async login(@Body() loginUserDto: LoginUserDto) {
    const user = await this.userService.validateUser(loginUserDto);

    if (!user) {
      throw new Error('Invalid credentials');
    }

    return this.userService.login({
      sub: user._id.toString(),
      email: user.email,
      username: user.username,
    });
  }

  @Post('refreshToken')
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const payload = await this.userService.verifyToken(refreshToken);

    if (payload instanceof UnauthorizedException) {
      throw payload;
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
    const user = await this.userService.findbyId(payload.sub);

    if (user instanceof UnauthorizedException) {
      throw user;
    }

    if (!user) {
      throw new Error('user does not exist');
    }

    return this.userService.login({
      email: user.email,
      sub: user._id.toString(),
    });
  }
}
