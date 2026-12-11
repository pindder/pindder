import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Request } from 'express';
import { Token } from '../tokens/schemas/token.schema';
import { Model } from 'mongoose';

@Injectable()
export class AuthGuard implements CanActivate {
  
  constructor(
    @InjectModel(Token.name) private readonly tokenModel: Model<Token>, 
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ):  Promise<boolean>  {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException();
    }

    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('AUTH_SECRET'), // Pass secret here
      });

      if(payload) {
        const token = await this.tokenModel.findOne({ account: payload.sub, status: 'ACTIVE' });
        if(!token) {
          throw new UnauthorizedException('Invalid Token!');
        }
      }
      request['user'] = payload;
    } catch (error){
      console.log(error);
      throw new UnauthorizedException('Unauthorized! Access denied.');
    }

    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
