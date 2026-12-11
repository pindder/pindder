import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateSubscriptionDto } from './dto/create-subscription.dto';
import { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Subscription } from './schemas/subscription.schema';
import { Model } from 'mongoose';
import { PaymentService } from '../payments/payment.service';
import { IResponse, PaymentStatus, PaymentTypes, SubscriptionStatus } from '@pindder/contracts';
import { generateCode } from '../shared/helpers';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Plan } from '../plans/schema/plan.schema';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { Payment } from '../payments/schemas/payment.schema';
import { AssignSubscriptionDto } from './dto/assign-subscription.dto';

@Injectable()
export class SubscriptionService {
  private readonly logger = new Logger(SubscriptionService.name);

  constructor(
    private readonly paymentService: PaymentService,
    @InjectModel(Subscription.name) private readonly subscriptionModel: Model<Subscription>,
    @InjectModel(Plan.name) private readonly planModel: Model<Plan>,
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(Payment.name) private paymentModel: Model<Payment>,
    private readonly eventEmitter: EventEmitter2
  ) {}

  async assignSubscription(assignSubscriptionDto: AssignSubscriptionDto, activity?: string) {
    try {
      let selected_plan; 

      if(assignSubscriptionDto.plan_id) {
        selected_plan = await this.planModel.findById(assignSubscriptionDto.plan_id);
      } else {
        selected_plan = await this.planModel.findOne({ free: true });
      }

      if(!selected_plan) {
        throw new NotFoundException(`Plan not found!`);
      }

      const tailor = await this.tailorModel.findById(assignSubscriptionDto.user_id);

      if(!tailor) {
        throw new NotFoundException(`Tailor not found!`);
      }

      let subscription;
      subscription = await this.subscriptionModel.findOne({ 'tailor._id': tailor._id });

      if(subscription) {
        subscription.plan = selected_plan;
        subscription.status = SubscriptionStatus.active;
        
        await subscription.save()

      } else {
        subscription = await this.subscriptionModel.create({
          tailor: tailor._id,
          plan: selected_plan,
          status: SubscriptionStatus.active,
        });

        await subscription.save();

      }

      this.eventEmitter.emit('account.subscription.assigned', { user: tailor, sub: subscription });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: `${subscription.plan.name} subscription activated for ${tailor.fullname}`,
        data: subscription
      }

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async create(createSubscriptionDto: CreateSubscriptionDto, user: any) {
    const res: IResponse<any> = {
      statusCode: 200,
      msg: '',
    };

    try {
      const idempotencyKey = generateCode(12);
      const userDoc = await this.tailorModel.findById(user.sub);
      
      if(!userDoc) {
        throw new NotFoundException('Account not found.');
      }

      const acct = userDoc.toObject();
      const planDoc = await this.planModel.findOne({ plan_id: createSubscriptionDto.plan_id });
      
      if(!planDoc) {
        throw new NotFoundException('Plan not found.');
      }

      const plan = planDoc.toObject();
      const subscription = await this.subscriptionModel.findOne({ 'tailor._id': user.sub });

      if(!subscription) {
        const newSubscription = await this.subscriptionModel.create({
          tailor: acct._id,
          plan: plan,
          status: SubscriptionStatus.none,
        });

        res.data = await this.subscribe(
          {...createSubscriptionDto, idempotencyKey: idempotencyKey }, 
          acct, plan.amount, 
          newSubscription._id.toString()
        );

        return res;
      }
      
      if(subscription.status === SubscriptionStatus.active) {
        this.logger.log(`User already has an active subscription:`, subscription);
        res.msg = `User already has an active subscription`;
        return res;
      }

      await this.paymentModel.updateMany({ 
        $and: [
          { paymentType: PaymentTypes.SUBSCRIPTION },
          { 'tailor._id': acct._id },
          { status: PaymentStatus.PROCESSING },
          { subscription: subscription._id }
        ]
      }, { $set: { status: PaymentStatus.ABANDONED }});

      res.data = await this.subscribe(
        {...createSubscriptionDto, idempotencyKey: idempotencyKey },  
        acct, plan.amount, 
        subscription._id.toString()
      );

      return res;
    } catch(error: any) {
      this.logger.error('Failed to create Paystack plan', error.response?.data);
      throw new InternalServerErrorException(error);
    }
  }

  async subscribe(createSubscriptionDto: CreateSubscriptionDto, acct: any, amount: number, sub_id?: string) {
    const response = await this.paymentService
      .processSubscription(
        {
          ...createSubscriptionDto, 
          amount: amount,           
          idempotencyKey: createSubscriptionDto.idempotencyKey,
          plan_code: createSubscriptionDto.plan_code
        }, 
        acct,
        sub_id
      );

    const res: IResponse<any> = {
      statusCode: 200,
      msg: 'Checkout Url',
      data: response
    };

    return res;
  }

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

  async findOne(id: string): Promise<Subscription | null> {
    try {
      const subscription = await this.subscriptionModel
      .findOne({ 
        $or: [
          { tailor: id },
        ]
      })
      .populate('tailor')
      .populate('brand')
      .exec();

      return subscription;
    } catch(error: any) {
      return error;
    }
  }

  update(id: number, updateSubscriptionDto: UpdateSubscriptionDto) {
    return `This action updates a #${id} subscription`;
  }

  remove(id: number) {
    return `This action removes a #${id} subscription`;
  }

  @OnEvent('subscription.payment.successful')
  async handleSubscriptionFulfilled(payload: {
    email: string;
    amount: number;
    reference: string;
    subscriptionCode: string;
    metadata: any;
  }) {
    this.logger.log(`Processing successful subscription payment for ${payload.email}`);
    
    const subscription = await this.subscriptionModel.findOne({ plan: payload.metadata.plan });

    if(!subscription) {
      this.logger.error(`Subscription not found!`);
      return;
    }

    subscription.metadata = payload.metadata;
    subscription.status = SubscriptionStatus.active;

    await subscription.save();
    return;
  }

  @OnEvent('account.subscription.assign')
  async handleSubscriptionAssignment(payload: {
    user: Tailor
  }) {
    // Handle subscription assignment logic
    try {
      await this.assignSubscription({ user_id: payload.user._id.toString() });
      this.logger.log('EVENT_LOG:', {
        type: 'Subscription Assigned',
        account: payload.user
      });

      return;
    } catch(error: unknown) {
      this.logger.error('EVENT_LOG:', error);
      return;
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

  @OnEvent('account.subscription.cancel')
  async handleSubscriptionCancellation(payload: {
    user: Tailor
  }) {
    // Handle subscription cancellation logic
    try {
      const subscription = await this.subscriptionModel.findOne({ tailor: payload.user._id });

      if(!subscription) {
        this.logger.error(`Subscription not found for user ${payload.user.email}`);
        return;
      }

      subscription.status = SubscriptionStatus.cancelled;
      await subscription.save();

      this.logger.log('EVENT_LOG:', {
        type: 'Subscription Cancelled',
        account: payload.user
      });
      return;
    } catch(error: unknown) {
      this.logger.error('EVENT_LOG:', error);
      return;
    }
  }
}
