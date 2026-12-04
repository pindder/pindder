import { Module } from '@nestjs/common';
import { ClientService } from './client.service';
import { ClientController } from './client.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { Client, ClientSchema } from './schemas/client.schema';
import { Brand, BrandSchema } from '../brands/schemas/brand.schema';
import { Follow, FollowSchema } from './schemas/follows.schema';
import { JwtService } from '@nestjs/jwt';
// import { SharedService } from '../shared/shared.service';
import { TokenModule } from '../tokens/token.module';
import { NotificationService } from '../notifications/notification.service';
import { NotificationModule } from '../notifications/notification.module';
import { Notification, NotificationSchema } from '../notifications/schema/notification.schema';
import { TailorModule } from '../tailors/tailor.module';
import { MeasurementModule } from '../measurements/measurement.module';
import { SharedModule } from '../shared/shared.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Client.name, schema: ClientSchema },
      { name: Brand.name, schema: BrandSchema },
      { name: Follow.name, schema: FollowSchema },
      { name: Notification.name, schema: NotificationSchema }
    ]),
    TokenModule,
    TailorModule,
    NotificationModule,
    MeasurementModule,
    SharedModule
  ],
  controllers: [ClientController],
  providers: [ClientService, JwtService, NotificationService],
  exports: [MongooseModule]
})
export class ClientModule {}
