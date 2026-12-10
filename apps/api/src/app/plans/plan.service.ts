import { BadRequestException, ConflictException, HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreatePlanDto } from './dto/create-plan.dto';
import { UpdatePlanDto } from './dto/update-plan.dto';
import { ConfigService } from '@nestjs/config';
// import { HttpService } from '@nestjs/axios';
import { InjectModel } from '@nestjs/mongoose';
import { IPlanModel, Plan } from './schema/plan.schema';
import { AccountTypes, IResponse, PlanIntervals } from '@pindder/contracts';
import { StripeService } from '../payments/stripe.service';
import Stripe from 'stripe';
import { OnEvent } from '@nestjs/event-emitter';

@Injectable()
export class PlanService {
  private stripe: Stripe;
  private readonly logger = new Logger(PlanService.name);

  constructor(
    // private httpService: HttpService,
    private readonly configService: ConfigService,
    @InjectModel(Plan.name) private readonly planModel: IPlanModel,
    private readonly stripeService: StripeService
  ) {
    const secretKey = this.configService.getOrThrow<string>('STRIPE_SECRET_KEY');
    
    if(!secretKey) {
        this.logger.warn('Missing stripe seceret key!');
    }

    this.stripe = new Stripe(secretKey, {
        apiVersion: '2026-10-28.endive', // Match your Stripe API version
    });
  }

  async create(createPlanDto: CreatePlanDto, type?: string) {
    try {
      const { features, recommended } = createPlanDto

      if(type || createPlanDto.amount < 100) {
        const freePlan = await this.planModel.findOne({ free: true });

        if(freePlan) {
          throw new ConflictException(`You can have only one free plan!`);
        }

        const newPlan = new this.planModel();

        newPlan.name = "Starter";
        newPlan.interval = PlanIntervals.year;
        newPlan.features = [
          'Maximum of 10 catalog', 
          'Maximum of 3 style images per catalog', 
          'Maximum of 25 orders', 
          'Maximum of 25 clients', 
          'Maximum of 2 measurements per client', 
          'Maximum of 1 withdrawal account', 
          'No access to Logistic service', 
          'No visibility on pindder marketplace'
        ];
        newPlan.free = true;
        newPlan.amount = createPlanDto.amount ?? 0;
        newPlan.description = createPlanDto.description ?? 'This is our starter package, upgrade for advanced features'; 
        newPlan.recommended = createPlanDto.recommended ?? false;

        await newPlan.save();
      } else {
        if(features.length < 2) {
          throw new BadRequestException(`A plan must have at least two features`);
        }

        createPlanDto.interval = createPlanDto.interval ?? 'month';

        await this.stripeService.createSubscriptionProduct(createPlanDto, recommended);
      }


      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Plan created successfully',
      };

      return res;
    } catch (error: any) {
      this.logger.error('Failed to create Paystack plan', error.response?.data);
      throw new InternalServerErrorException(error);
    } 
  }

  async synchronizePlans() : Promise<any> {
    try {
      const response = await this.stripe.products.list({
        active: true,
        type: 'service'
      });

      if (response.data?.length > 0) {
        const plansOp = response.data.map((plan) => {
          const rawFeatures = plan.metadata?.features;
          const features =
            typeof rawFeatures === 'string'
              ? rawFeatures
                  .split(',')
                  .map((f: string) => f.trim())
                  .filter(Boolean)
              : [];
          const description = plan.description ?? undefined;
          
          return {
            updateOne: {
              filter: { name: plan.name },
              update: {
                $set: {
                  name: plan.name,
                  description: description,
                  metadata: plan.metadata,
                  active: plan.active,
                  features,
                },
                $setOnInsert: {
                  createdAt: new Date(),
                },
              },
              upsert: true,
            },
          };
        });

        return this.planModel.bulkWrite(plansOp, { ordered: false });
      }

      return response;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async findAll(user: any) {
    let filtered_plans;

    try {
      const plans = await this.planModel.getPlansWithStatistics();

      if(!plans) {
        throw new NotFoundException(`No available plans at this time!`);
      }

      
      if(user.acctType === AccountTypes.TAILOR) {
         filtered_plans = plans.filter(plan => {
          return plan.free === false
        });
      } 
      
      const res: IResponse<Plan[]> = {
        statusCode: 200,
        msg: 'List of available plans',
        data: user.acctType === AccountTypes.TAILOR ? filtered_plans : plans
      };

      return res;
    } catch(error: any) {
      this.logger.log(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async listPlans() {
    try {
      const plans = (await this.planModel.find().sort({ amount: 1 })).filter(plan => plan.free === false);

      if(!plans) {
        throw new NotFoundException(`No available plans at this time!`);
      }
      
      const res: IResponse<Plan[]> = {
        statusCode: 200,
        msg: 'List of available plans',
        data: plans
      };

      return res;
    } catch(error: any) {
      this.logger.log(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findOne(id: number) {
    return `This action returns a #${id} plan`;
  }

  async getPlan(id: string) {
    try {
      const plan = await this.planModel.findById(id);

      return plan;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async update(id: string, updatePlanDto: UpdatePlanDto) {
    try {
      const plan = await this.planModel.findByIdAndUpdate(id, updatePlanDto, { returnDocument: 'after', upsert: true });

      if(!plan) {
        return new HttpException(`Plan not found!`, HttpStatus.NOT_FOUND);
      }

      await this.stripeService.updateSubscriptionProduct(updatePlanDto, plan);

      const res:IResponse<any> = {
        statusCode: 200,
        msg: 'Plan updated successfully',
        data: plan
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  remove(id: number) {
    return `This action removes a #${id} plan`;
  }

  @OnEvent('stripe.plan.created')
  async persistPlan() {
    return;
  }
}
