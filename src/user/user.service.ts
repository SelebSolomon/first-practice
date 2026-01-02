import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { Model } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { LoginUserDto } from './dto/login-user.dto';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { PayloadTypes } from '../auth/types/payload.types';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class UserService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
  ) {}

  async createUser(createUserDto: CreateUserDto): Promise<UserDocument> {
    const { email, username, password } = createUserDto;

    const existingUser = await this.userModel.findOne({ email });

    if (existingUser) {
      throw new Error('User already exist');
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const user = await this.userModel.create({
      username,
      password: hashPassword,
      email,
    });
    return user;
  }

  async validateUser(loginUserDto: LoginUserDto): Promise<UserDocument> {
    const { email, password } = loginUserDto;
    const user = await this.userModel.findOne({ email: email });

    if (!user) {
      throw new UnauthorizedException('User is not found');
    }

    const hashedPassword = await bcrypt.compare(password, user.password);

    if (!hashedPassword) {
      throw new UnauthorizedException('Invalid password or email');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-unsafe-assignment
    const userObj = user.toObject() as any;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    delete userObj.password;
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return userObj;
  }

  async login(payload: PayloadTypes) {
    const { sub, email, username } = payload;

    const user = await this.userModel.findById(sub).exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const access_token = this.jwtService.sign(
      { sub, email, username },
      {
        expiresIn: '1d',
      },
    );

    const refresh_token = this.jwtService.sign(
      { sub, email, username },
      {
        expiresIn: '30d', // 30 days
      },
    );

    return {
      access_token,
      refresh_token,
    };
  }

  verifyToken(token: string) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return
      return this.jwtService.verify(token, { secret: process.env.JWT_SECRET });
    } catch (error) {
      throw new UnauthorizedException('invalid token ' + error);
    }
  }

  findbyId(id: string) {
    return this.userModel.findById(id);
  }
}
