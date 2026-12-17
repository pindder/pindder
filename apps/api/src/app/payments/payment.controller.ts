import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Query,
  Req
} from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { StripeService } from './stripe.service';
import { FlutterwaveService } from './flutterwave.service';
import Stripe from 'stripe';

@Controller('payment')
export class PaymentController {
  constructor(
    private readonly stripeService: StripeService,
    private readonly flwService: FlutterwaveService
  ) {}

  /** FLUTTERWAVE PAYMENTS CONTROLLERS */
  @UseGuards(AuthGuard)
  @Get('flw/banks')
  async fetchBanks() {
    return this.flwService.fetchBanks();
  }

  @UseGuards(AuthGuard)
  @Post('flw/checkout')
  async getCheckoutUrlFlw(
    @Query('order_id') order_id: string,
    @Req() req: any
  ) {
    return this.flwService.checkout(order_id, req.user);
  }

  @UseGuards(AuthGuard)
  @Get('flw/transactions/:acct_id')
  async getTransactions(
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('last_id') last_id: string,
    @Param('acct_id') acct_id: string
  ) {
    return this.flwService.getTransactions(acct_id, page, limit, last_id);
  }

  /** STRIPE PAYMENTS CONTROLLERS */
  @UseGuards(AuthGuard)
  @Get('stripe/account')
  async getAccount(@Req() req: any) {
    return this.stripeService.retrieveStripeAccount(req.user);
  }

  @UseGuards(AuthGuard)
  @Post('stripe/checkout')
  async getCheckoutUrl(
    @Query('item_id') item_id: string,
    @Req() req: any
  ) {
    return this.stripeService.createCheckoutSession(item_id, req.user);
  }

  @UseGuards(AuthGuard)
  @Post('stripe/subscribe/:product_id')
  async createSubscription(
    @Param('product_id') product_id: string,
    @Req() req: any
  ) {
    return this.stripeService.createSubscription(product_id, req.user);
  }

  @UseGuards(AuthGuard)
  @Get('stripe/subscription/:id/cancel')
  async deleteSubscription(@Param('id') sub_id: string, @Req() req: any): Promise<Stripe.Subscription> {
    return this.stripeService.deleteSubscription(sub_id, req.user);
  }
}
