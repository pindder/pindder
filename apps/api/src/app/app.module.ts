import { MiddlewareConsumer, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { BrandModule } from './brands/brand.module';
import { UserModule } from './users/user.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrderModule } from './orders/order.module';
import { ClientModule } from './clients/client.module';
import { DesignModule } from './designs/design.module';
import { SubscriptionModule } from './subscriptions/subscription.module';
import { AdminModule } from './admins/admin.module';
import { MeasurementModule } from './measurements/measurement.module';
import { TailorModule } from './tailors/tailor.module';
import { SharedModule } from './shared/shared.module';
import { TokenModule } from './tokens/token.module';
import { AccountModule } from './accounts/account.module';
import { PaymentModule } from './payments/payment.module';
import { ColorsModule } from './colors/colors.module';
import { ReferralsModule } from './referrals/referrals.module';
import { WebhookModule } from './webhooks/webhook.module';
import { NotificationModule } from './notifications/notification.module';
import { PlanModule } from './plans/plan.module';
import { BankDetailModule } from './bank-details/bank-detail.module';
import { AddressModule } from './addresses/address.module';
import { LedgerModule } from './ledger/ledger.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AiModule } from '@nestjs/ai';
import { anthropic } from '@ai-sdk/anthropic';
import { PlanValidatorMiddleware } from './middlewares/plan-validator.middleware';
import { ChatModule } from './chat/chat.module';

@Module({
  imports: [
    AiModule.forRoot({
      isGlobal: true,
      models: {
        default: anthropic('claude-opus-5-5'),
        fast: {
          model: anthropic('claude-haiku-5-5'),
          fallback: 'default',
        },
      },
      defaults: { timeout: '30s', retry: { attempts: 3 } },
    }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['apps/api/.env', '.env'],
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGO_URI'),
      }),
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    BrandModule,
    UserModule,
    OrderModule,
    ClientModule,
    DesignModule,
    SubscriptionModule,
    AdminModule,
    MeasurementModule,
    TailorModule,
    SharedModule,
    TokenModule,
    AccountModule,
    PaymentModule,
    ColorsModule,
    ReferralsModule,
    WebhookModule,
    NotificationModule,
    PlanModule,
    BankDetailModule,
    AddressModule,
    LedgerModule,
    SharedModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [AppService],
  exports: [AiModule],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PlanValidatorMiddleware).forRoutes(
      // {
      //   path: 'designs',
      //   method: RequestMethod.POST
      // },
      // {
      //   path: 'designs',
      //   method: RequestMethod.PATCH
      // },
      // {
      //   path: 'orders',
      //   method: RequestMethod.POST
      // },
      // {
      //   path: 'orders',
      //   method: RequestMethod.PATCH
      // },
      // {
      //   path: 'clients',
      //   method: RequestMethod.POST
      // },
      // {
      //   path: 'clients',
      //   method: RequestMethod.PATCH
      // },
    );
  }
}
