import { Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Order } from './schemas/order.schema';
import { Model, QueryFilter, Types } from 'mongoose';
import { AccountTypes, DataTypes, DataTypesIcon, IOrderItem, IOrderStyle, IResponse, NotificationActions, OrderStatus } from '@pindder/contracts';
import { Client } from '../clients/schemas/client.schema';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { generateCode } from '../shared/helpers';
import { Quote } from './schemas/quote.schema';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { NotificationService } from '../notifications/notification.service';
// import { OrderStatus } from '@pindder/contracts';
import { OnEvent } from '@nestjs/event-emitter';
import { User } from '../users/schemas/user.schema';

@Injectable()
export class OrderService {
  private logger = new Logger(OrderService.name);

  constructor(
    @InjectModel(Quote.name) private readonly quoteModel: Model<Quote>,
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(Client.name) private readonly clientModel: Model<Client>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    private readonly notificationService: NotificationService,
  ) {}

  @OnEvent('order.payment.successful')
  async handleOrderPaymentFulfilled(payload: {
    email: string;
    amount: number;
    reference: string;
    subscriptionCode: string;
    metadata: any;
  }) {
    this.logger.log(`Processing successful subscription payment for ${payload.email}`);
    
    // TODO: Update database (e.g., set user's subscription status to 'active', 
    // save subscriptionCode, extend expiration date)
    
    // Example:
    // await this.userService.activateUserSubscription(payload.email, payload.subscriptionCode);
  }

  async create(createOrderDto: CreateOrderDto, user: any) {
    try {
      const newOrder = new this.orderModel(createOrderDto);
      //console.log(createOrderDto);

      if(user.acctType === AccountTypes.TAILOR) {
        const [tailor, client] = await Promise.all([
          this.tailorModel.findById(user.sub).lean(),
          this.clientModel.findById(createOrderDto.client).lean()
        ]);

        if(!tailor || !client) {
          return;
        }

        newOrder.tailor = tailor._id;
        newOrder.tailorRecord = tailor;
        newOrder.client = client._id;
        newOrder.clientRecord = client;
      } else if(user.acctType === AccountTypes.USER){
        const [tailor, client] = await Promise.all([
          this.tailorModel.findById(createOrderDto.tailor).lean(),
          this.userModel.findById(user.sub).lean()
        ]);

        if(!tailor || !client) {
          return;
        }

        newOrder.tailor = tailor._id;
        newOrder.tailorRecord = tailor;
        newOrder.client = client._id;
        newOrder.clientRecord = client;
      }

      const styles: any[] = [];

      createOrderDto.styles.forEach((style: IOrderStyle) => {
        styles.push(style)
      });
      
      newOrder.styles = styles;
      newOrder.orderId = `ORD-${generateCode(12)}`;
      await newOrder.save();

      // if(newOrder.paymentMethod === PaymentMethods.ONLINE) {
      //   await this.paymentService.processOrderPayment({
      //     callbackUrl: '',
      //     orderId: newOrder._id.toString()
      //   });
      // }

      await this.notificationService.create({
        initiator: user.acctType === AccountTypes.TAILOR ? newOrder.tailor._id : newOrder.client._id,
        dependent: user.acctType === AccountTypes.TAILOR ? newOrder.client._id : newOrder.tailor._id, 
        type: DataTypes.ORDER,
        action: NotificationActions.ORDER_CREATED,
        title: 'New Order',
        icon: DataTypesIcon.ORDER,
        message: `Order #${newOrder.orderId} has been created.`,
        data: {
          ...newOrder
        },
      });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Order created successfully',
        data: newOrder
      }

      return res;
    } catch(error: any) {
      console.log(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async createQuote(order_id: string, createQuoteDto: CreateQuoteDto) {
    try {
      const quote = new this.quoteModel(createQuoteDto);
      
      await quote.save();

      // const order = await this.orderModel.findByIdAndUpdate(order_id, {
      //   $push: { quotes: quote._id }
      // }, { upsert: true, returnDocument: 'after' });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Quote created successfully',
        data: quote
      }

      return res;
    } catch(error: any) {
      console.log(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findOrderQuotes(order_id: string) {
    try {
      const quotes = await this.quoteModel.find({ order: order_id }).exec();

      if (!quotes || quotes.length === 0) {
        const res: IResponse<any> = {
          statusCode: 404,
          msg: 'No quotes found for this order',
          data: []
        }
  
        return res;
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Order quotes retrieved successfully',
        data: quotes
      }

      return res;
    } catch(error: any) {
      console.log(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findAll(user: any, status?: string, page = 1, size = 25) {
    try {
      const filter: QueryFilter<Order> = {};

      if(user.acctType !== AccountTypes.ADMIN) {
        // 1. Build base filter matching user involvement
        filter.$or = [
          { tailor: user.sub },
          { client: user.sub },
        ];
      }

      // 2. Conditionally attach status filter if present
      if (status) {
        filter.status = status;
      }

      const [orders, totalOrders] = await Promise.all([
        this.orderModel
        .find(filter)
        .limit(size)
        .sort({ createdAt: -1 })
        .populate('client')
        .populate('tailor')
        .exec(),
        this.orderModel.countDocuments(filter)
      ]);

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'List of orders',
        data: orders,        
        meta: {
          total: totalOrders,
          hasNextPage: totalOrders > size,
          limit: size,
          page: page,
          hasPreviousPage: page > 1,
        }
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async search(query: string, user: any) {
    try {
      const sanitizedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(sanitizedQuery, 'i');

      const conditions: Record<string, any>[] = [
        {
          $or: [
            { status: searchRegex },
            { deliveryMethod: searchRegex },
            { 'clientRecord.fullname': searchRegex },
            { 'clientRecord.firstname': searchRegex },
            { 'clientRecord.lastname': searchRegex },
            { 'clientRecord.email': searchRegex },
            { 'tailorRecord.firstname': searchRegex },
            { 'tailorRecord.lastname': searchRegex },
            { 'tailorRecord.email': searchRegex },
          ],
        },
      ];

      if (user?.sub && Types.ObjectId.isValid(user.sub)) {
        const userId = new Types.ObjectId(user.sub);
        conditions.push({
          $or: [
            { 'clientRecord._id': new Types.ObjectId(userId) },
            { 'tailorRecord._id': new Types.ObjectId(userId) },
            { client: new Types.ObjectId(userId) },
            { tailor: new Types.ObjectId(userId) }
          ],
        });
      }

      const orderFilter: QueryFilter<Order> = {
        $and: conditions,
      };

      // const orders = await this.orderModel.aggregate([
      //   {
      //     $lookup: {
      //       from: 'clients',
      //       localField: 'client',
      //       foreignField: '_id',
      //       as: 'client'
      //     }
      //   },
      //   {
      //     $unwind: {
      //       path: '$client',
      //       preserveNullAndEmptyArrays: true
      //     }
      //   },
      //   {
      //     $lookup: {
      //       from: 'tailors',
      //       localField: 'tailor',
      //       foreignField: '_id',
      //       as: 'tailor'
      //     }
      //   },
      //   {
      //     $unwind: {
      //       path: '$tailor',
      //       preserveNullAndEmptyArrays: true
      //     }
      //   },
      //   {
      //     $match: orderFilter
      //   },
      //   {
      //     $sort: { createdAt: -1 }
      //   }
      // ]);

      const orders = await this.orderModel
      .find(orderFilter)
      .populate('client')
      .populate('tailor')
      .exec();

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'List of orders',
        data: orders,        
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findOne(id: string) {
    try {
      const order = await this.orderModel
      .findById(id)
      .populate('client')
      .populate('tailor')
      .exec();

      const res: IResponse<IOrderItem | any> = {
        statusCode:  200,
        msg: 'Order Item',
        data: order
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async getOrder(id: string) {
    try {
      const order = await this.orderModel
      .findById(id)
      .populate('client')
      .populate('tailor')
      .lean()
      .exec();

      return order;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async update(id: string, updateOrderDto: UpdateOrderDto) {
    try {
      const order = await this.orderModel.findByIdAndUpdate(id, updateOrderDto, {
        returnDocument: 'after', upsert: true
      });

      if(!order) {
        throw new NotFoundException(`Order was not found!`);
      }

      const res: IResponse<Order> = {
        statusCode: 200,
        msg: 'Order updated successfully.',
        data: order
      };

      return res;
    } catch(error: unknown) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async cancelOrder(id: string) {
    
    try{
      const order = await this.orderModel.findByIdAndUpdate(id, {
        status: OrderStatus.CANCELLED
      }, { upsert: true, returnDocument: 'after' });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Order Cancelled Successfully!',
        data: order
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }
}
