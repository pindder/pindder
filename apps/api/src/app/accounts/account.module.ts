import { Module } from '@nestjs/common';
import { AccountService } from './account.service';
import { AccountController } from './account.controller';
import { SharedService } from '../shared/shared.service';
import { JwtService } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { Tailor, TailorSchema } from '../tailors/schemas/tailor.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Brand, BrandSchema } from '../brands/schemas/brand.schema';
import { TokenModule } from '../tokens/token.module';
import { HttpModule } from '@nestjs/axios';
import { RedisService } from '../shared/redis.service';
import { Country, CountrySchema } from '../shared/schemas/country.schema';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),
    MongooseModule.forFeature([
      { name: Tailor.name, schema: TailorSchema },
      { name: User.name, schema: UserSchema },
      { name: Brand.name, schema: BrandSchema },
      { name: Country.name, schema: CountrySchema, }
    ]),
    TokenModule
  ],
  controllers: [AccountController],
  providers: [AccountService, SharedService, JwtService, RedisService],
})
export class AccountModule {}
