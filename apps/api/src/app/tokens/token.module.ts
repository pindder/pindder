import { Global, Module } from '@nestjs/common';
import { TokenService } from './token.service';
import { TokenController } from './token.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Token, TokenSchema } from './schemas/token.schema';

@Global()
@Module({
  imports: [MongooseModule.forFeature([
    { name: Token.name, schema: TokenSchema }
  ])],
  exports: [MongooseModule],
  controllers: [TokenController],
  providers: [TokenService],
})
export class TokenModule {}
