import {
  Get,
  Body,
  Controller,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { CreateTailorDto } from '../tailors/dto/create-tailor.dto';
import { IResponse, IVerification } from '@pindder/contracts';
import { AuthGuard } from './auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('admin-login')
  adminLogin(@Body() loginDto: LoginDto) {
    return this.authService.adminLogin(loginDto);
  }

  @Post('login-user')
  userLogin(@Body() loginDto: LoginDto) {
    return this.authService.userLogin(loginDto);
  }

  @Post('register-user')
  userRegistration(@Body() createUserDto: CreateUserDto) {
    return this.authService.userRegistration(createUserDto);
  }

  @Post('login-tailor')
  tailorLogin(@Body() loginDto: LoginDto) {
    return this.authService.tailorLogin(loginDto);
  }

  @Post('register-tailor')
  tailorRegistration(@Body() tailorCreateDto: CreateTailorDto) {
    return this.authService.tailorRegistration(tailorCreateDto);
  }

  @Post('verify-code')
  verifyCode(@Body() verificationDto: IVerification) {
    return this.authService.verifyOneTimeLoginCode(verificationDto);
  }

  @Get('resend-token') 
  async resendToken(@Query('email') email: string, @Query('acctType') acctType: string) {
    const res: IResponse<any> = {
      statusCode: 200,
      msg: 'Verification code has been sent to your email'
    };

    if(await this.authService.resendToken(email, acctType)) {
      return res;
    } else {
      res.statusCode = 400;
      res.msg = '';
      return 
    }
  }

  @UseGuards(AuthGuard)
  @Get('logout')
  async logout(@Req() req: any) {
    return this.authService.logout(req.user);
  }
}
