import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Subscription } from './schemas/subscription.schema';
import { Model } from 'mongoose';
import { AccountStatus, IResponse, SubscriptionStatus } from '@pindder/contracts';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Plan } from '../plans/schema/plan.schema';
import { Tailor } from '../tailors/schemas/tailor.schema';
import Stripe from 'stripe';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    @InjectModel(Subscription.name) private readonly subscriptionModel: Model<Subscription>,
    @InjectModel(Plan.name) private readonly planModel: Model<Plan>,
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    private readonly eventEmitter: EventEmitter2
  ) {}

  async findAll() {
    try {
      const subs = await this.subscriptionModel
      .find()
      .populate('plan')
      .exec();

      if(!subs) {
        throw new NotFoundException(`No subscriptions found!`);
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'List of all subscriptions',
        data: subs
      };

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async filterByStatus(query: string) {
    try {
      const sanitizedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(sanitizedQuery, 'i');

      const subs = await this.subscriptionModel.find({
        $or: [
          { status: searchRegex },
          { name: searchRegex },
        ]
      });

      return subs;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findOne(id: string) {
    try {
      const subscription = await this.subscriptionModel
      .findOne({ 
        $or: [
          { tailor: id },
        ]
      })
      .populate('tailor', 'firstname lastname fullname email referralCode status username')
      .populate('brand')
      .select('-plan')
      .lean()
      .exec();

      if(!subscription) {
        throw new NotFoundException(``);
      }

      const plan = await this.planModel.findOne({ 'metadata.product.id': subscription.plan.product });

      if(!plan) {
        throw new NotFoundException(``);
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Your active subscription',
        data: {...subscription, plan: plan},
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  update(id: number, updateSubscriptionDto: UpdateSubscriptionDto) {
    return `This action updates a #${id} subscription`;
  }

  remove(id: number) {
    return `This action removes a #${id} subscription`;
  }

  @OnEvent('customer.subscription.created')
  async handleSubscriptionCreated(subscription: Stripe.CustomerSubscriptionCreatedEvent) {
    try {
      const sub = subscription.data.object;

      const tailor = await this.tailorModel.findOne({ stripeCustomerId: sub.customer.toString() });

      if(!tailor) {
        this.logger.log(`The specified user with the stripe_customer_id ${sub.customer} was not found in the DB:`);
        return;
      }

      const periodEndSec = sub.items.data.at(-1)?.current_period_end;
      const expiresAt = periodEndSec ? new Date(periodEndSec * 1000) : undefined;

      const updated = await this.subscriptionModel.findOneAndUpdate(
        { tailor: tailor._id },
        {
          $set: {
            status: sub.status,
            brand: tailor.brand?.toString(),
            plan: sub.items.data.at(-1)?.plan,
            stripeSubId: sub.id,
            expiresAt: sub.items.data.at(-1)?.current_period_end,
            ...(expiresAt ? { expiresAt } : {}),
            'metadata.lastEventId': subscription.id,
            'metadata.lastEventType': subscription.type,
            'metadata.data': sub
          },
          $setOnInsert: {
            tailor: tailor._id,
            brand: tailor.brand
          },
        },
        { upsert: true, returnDocument: 'after' }
      );

      this.logger.log(`New subscription created for user with id ${tailor._id}::`, updated._id);

      this.eventEmitter.emit('account.subscription.assigned', { user: tailor, sub: updated});
      // this.eventEmitter.emit('subscription.created.sendmail', { tailor: tailor, subscription: subscription });

      return;
    } catch(error: any) {
      this.logger.error(error);
      return;
    }
  }

  @OnEvent('customer.subscription.deleted')
  async handleSubscriptionDeleted(payload: {
    subscription: Stripe.CustomerSubscriptionDeletedEvent,
    stripe_customer_id: string
  }) {
    try {
      const tailor = await this.tailorModel
      .findOne({ 
        stripeCustomerId: payload.stripe_customer_id, 
        status: { $ne: AccountStatus.DELETED }
      });

      if(!tailor) {
        this.logger.log(`The tailor with stripe_customer_id ${payload.stripe_customer_id} was not found in the DB;`);
        return;
      }

      const subscription = await this.subscriptionModel
      .findOneAndUpdate(
        { 
          stripeSubId : payload.subscription.id, 
          status: { $ne: SubscriptionStatus.deleted } 
        },
        { $set: {
          status: SubscriptionStatus.deleted,
          metadata: payload.subscription
        }},
        { upsert: true, returnDocument: 'after' }
      );

      this.logger.log(`Subscription with id ${subscription._id} has been cancelled.`);

      this.eventEmitter.emit('subscription.cancelled.sendmail', { tailor: tailor, subscription: subscription });
      this.eventEmitter.emit('account.assign.starter.package', tailor._id.toString());

      return;
    } catch(error: any) {
      this.logger.error(error);
      return;
    }
  }

  @OnEvent('account.assign.starter.package')
  async assignStarterPackage(user_id: string) {
    try {
      const plan = await this.planModel.findOne({ free: true });

      if(!plan) {
        throw new NotFoundException(`Plan not found!`);
      }

      const tailor = await this.tailorModel.findById(user_id);

      if(!tailor) {
        throw new NotFoundException(`Tailor not found!`);
      }

      const subscription = await this.subscriptionModel
      .findOneAndUpdate(
        { 'tailor._id': tailor._id },
        {
          $set: {
            status: 'active',
            plan: plan,
            expiresAt: null,
          },
          $setOnInsert: {
            stripeSubId: null,
            tailor: tailor._id,
            brand: tailor.brand
          },
        },
        {
          upsert: true,
          new: true,
          returnDocument: 'after'
        },
      );

      this.eventEmitter.emit('account.subscription.assigned', { user: tailor, sub: subscription });
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  @OnEvent('account.subscription.assigned')
  async handleSubscriptionAssigned(payload: { user: Tailor, sub: Subscription }) {
    const updated = await this.tailorModel.findByIdAndUpdate(
      payload.user._id, 
      { $set: { sub: payload.sub._id } },
      { upsert: true, returnDocument: 'after'}
    );
    this.eventEmitter.emit('stream.profile.update', updated);
  }
}
