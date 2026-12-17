import { HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { Order } from '../orders/schemas/order.schema';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../users/schemas/user.schema';
import { Client } from '../clients/schemas/client.schema';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { CreatePlanDto } from '../plans/dto/create-plan.dto';
import { Plan } from '../plans/schema/plan.schema';
import { AccountTypes, PaymentStatus } from '@pindder/contracts';
import { StripeAccount } from './schemas/stripe-account';
import { EmailService } from '../shared/email.service';
import { Brand } from '../brands/schemas/brand.schema';
import { UpdatePlanDto } from '../plans/dto/update-plan.dto';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Transaction } from './schemas/transaction';
import { CreateTransactionDto } from './dto/create-transaction.dto';

@Injectable()
export class StripeService {
    private stripe: Stripe;
    private logger = new Logger(StripeService.name);

    constructor(
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Plan.name) private readonly planModel: Model<Plan>,
        @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
        @InjectModel(Order.name) private readonly orderModel: Model<Order>,
        @InjectModel(Client.name) private readonly clientModel: Model<Client>,
        @InjectModel(Brand.name) private readonly brandModel: Model<Brand>,
        @InjectModel(StripeAccount.name) private readonly stripeAccountModel: Model<StripeAccount>,
        @InjectModel(Transaction.name) private readonly transactionModel: Model<Transaction>,
        private configService: ConfigService,
        private emailService: EmailService,
        private eventEmitter: EventEmitter2
    ) {
        const secretKey = this.configService.getOrThrow<string>('STRIPE_SECRET_KEY');

        if(!secretKey) {
            this.logger.warn('Missing stripe seceret key!');
        }

        this.stripe = new Stripe(secretKey, {
            apiVersion: '2026-10-28.endive', // Match your Stripe API version
        });
    }

    async createCheckoutSession(order_id: string, user: any) {
        try {
            const line_items: any[] = [];

            const order = await this.orderModel.findById(order_id);
            let client: User | Client | null;

            if(!order) {
                return new NotFoundException()
            }

            if(user.accountType === AccountTypes.USER) {
                client = await this.userModel.findById(user.sub);
            } else {
                client = await this.clientModel.findById(order.client);
            }

            if(!client) {
                return new NotFoundException();
            }

            if (client instanceof User && !client.stripeCustomerId) {
                const customer_id = await this.createStripeCustomer(client);

                if (!customer_id) {
                    this.logger.error('Could not save stripeCustomerId::', client);
                    throw new InternalServerErrorException('Unexpected server error, please try again later.');
                }                

                client.stripeCustomerId = customer_id; // Assign ONLY the string ID (e.g., cus_...)
                await client.save();
            }
            
            order.styles.forEach((style: any) => {
                const lineItem = {
                    price_data: {
                        currency: 'ngn',
                        product_data: {
                            name: style.name,
                        },
                        unit_amount: style.amount,
                    },
                    quantity: style.quantity
                }
                line_items.push(lineItem);
            }); 

            const session = await this.stripe.checkout.sessions.create({
                client_reference_id: order.orderId,
                allowed_payment_method_types: ['card', 'amazon_pay', 'revolut_pay'],
                line_items: line_items,
                mode: 'payment',
                success_url: 'https://pindder.onrender.com/profile/premium?session_id={CHECKOUT_SESSION_ID}',
                cancel_url: 'https://pindder.onrender.com/profile/premium?cancel=true',
                customer: client.stripeCustomerId,
            });

            this.logger.log('STRIPE_CHECKOUT_SESSION:', session);

            const new_transaction: CreateTransactionDto = {
                amount: order.totalAmount.toString(),
                checkoutUrl: session.url,
                tailor: order.tailor._id.toString(),
                client: order.client._id.toString(),
                type: 'order',
                service: order._id.toString(),
                sessionId: session.id,
                provider: 'stripe'
            }

            this.eventEmitter.emit('transaction.created', new_transaction);

            return { url: session.url };
        } catch(error: any) {
            this.logger.error('STRIPE_CHECKOUT_SESSION:', error);
            throw new InternalServerErrorException(error);
        }
    }

    async createSubscriptionProduct(createPlanDto: CreatePlanDto, recommended?: boolean) {
        try {
          // 1. Create the Product
          const product = await this.stripe.products.create({
            name: createPlanDto.name,
            description: createPlanDto.description,
          });
    
          // 2. Create a recurring Price attached to that Product
          const price = await this.stripe.prices.create({
            product: product.id,
            unit_amount: createPlanDto.amount * 100,
            currency: 'ngn',
            recurring: {
              interval: createPlanDto.interval, // Options: 'day', 'week', 'month', 'year'
              interval_count: 1, // e.g., every 1 month
            },
          });
    
          this.logger.log('NEW_STRIPE_PRODUCT::', product)
          this.logger.log('NEW_STRIPE_PRICE::', price);
          this.logger.log(`Created Product: ${product.id} and Price: ${price.id}`);
    
          const newPlan = await this.planModel.create({
            ...createPlanDto,
            metadata: {
              product: { ...product },
              price: { ...price }
            },
            amount: createPlanDto.amount,
            recommended: recommended ?? false
          });
    
          this.logger.log('NEW_PALN::', newPlan);
          return newPlan;
        } catch (error) {
          console.error('Failed to create Stripe product/price:', error);
          throw error;
        }
    }

    async updateSubscriptionProduct(updatePlanDto: UpdatePlanDto, plan: Plan) {
        try {
            // 1. Create the Product
            const product = await this.stripe.products.update(plan.metadata?.product.id.toString(), {
                name: plan.name,
                default_price: updatePlanDto.amount?.toString(),
                description: updatePlanDto.description,
                metadata: {
                    features: updatePlanDto.features!.join(','),
                }
            });
        
            // 2. Create a recurring Price attached to that Product
            const price = await this.stripe.prices.update(
                plan.metadata?.price?.id,
                {
                    active: plan.active,
                }
            );
    
            this.logger.log('UPDATED_STRIPE_PRODUCT::', product)
            this.logger.log('UPDATED_STRIPE_PRICE::', price);
            this.logger.log(`Updated Product: ${product.id} and Price: ${price.id}`);
            
            return
        } catch (error) {
            this.logger.error('Failed to create Stripe product/price:', error);
            throw error;
        }
    }

    async createSubscription(product_id: string, user: any): Promise<any> {
        try {
            let customerId: string | null = null;

            const [plan, tailor] = await Promise.all([
                this.planModel.findById(product_id),
                this.tailorModel.findOne({ _id: user.sub, status: { $ne: 'DELETED' } })
            ]);

            if(!plan || !tailor) {
                return new NotFoundException();
            }

            if (!tailor.stripeCustomerId) {
                const customer_id = await this.createStripeCustomer(tailor);

                if (!customer_id) {
                    this.logger.error('Could not save stripeCustomerId::', tailor);
                    throw new InternalServerErrorException('Unexpected server error occured, please try again later.');
                }                

                customerId = customer_id; // Assign ONLY the string ID (e.g., cus_...)
            }

            const session = await this.stripe.checkout.sessions.create({
                mode: 'subscription',
                customer: customerId ?? tailor.stripeCustomerId,
                line_items: [
                    {
                        price: plan.metadata?.price.id,
                        quantity: 1,
                    }
                ],
                currency: 'ngn',
                success_url: 'https://pindder.onrender.com/profile/premium?session_id={CHECKOUT_SESSION_ID}',
                cancel_url: 'https://pindder.onrender.com/profile/premium?cancel=true',
            });

            this.logger.log("NEW_SUBSCRIPTION::", session);

            const new_transaction: CreateTransactionDto = {
                amount: plan.amount.toString(),
                checkoutUrl: session.url,
                tailor: tailor._id.toString(),
                type: 'subscription',
                service: plan._id.toString(),
                sessionId: session.id,
                provider: 'stripe',
            }

            this.eventEmitter.emit('transaction.created', new_transaction);

            return { url: session.url };
        } catch(error: any) {
            this.logger.error(error);
            throw new InternalServerErrorException(error);
        } 
    }

    async deleteSubscription(subscription_id: string, user: any): Promise<Stripe.Subscription> {
        try {
            const tailor = await this.tailorModel
            .findOne({ _id: user.sub, status: { $ne: 'DELETED' } })
            ;

            if(!tailor) {
                this.logger.log(`Tailor with id ${user.sub} was not found in DB!`);
                throw new UnauthorizedException();
            }

            const cancelled_subscription = await this.stripe.subscriptions.cancel(subscription_id);

            if(!cancelled_subscription) {
                throw new InternalServerErrorException(``);
            }

            return cancelled_subscription;
        } catch(error: any) {
            this.logger.error(error);
            throw new InternalServerErrorException(error);
        }
    }

    async createConnectedAccount(user: Tailor, brand: Brand): Promise<any> {
        try {
            // create stripe connect express account 
            const account = await this.stripe.v2.core.accounts.create({
                contact_email: user.email,
                display_name: user.fullname,
                contact_phone: user.countryCode + user.tel,
                dashboard: 'express',
                configuration: {
                    recipient: {
                        capabilities: {
                            stripe_balance: {
                                stripe_transfers: {
                                    requested: true
                                },
                            },
                            bank_accounts: {
                                swift: {
                                    requested: true
                                }
                            }
                        }
                    }
                },
                defaults: {
                    responsibilities: {
                        fees_collector: 'application',
                        losses_collector: 'application'
                    }
                },
                identity: {
                    entity_type: 'individual',
                    business_details: {
                        registered_name: brand.name,
                    },
                    country: 'ng'
                },
                include: [
                    'defaults',
                    'identity',
                    'configuration.recipient'
                ]
            });

            // generate onboarding link for tailors to register their payout accounts on stripe
            const account_link = await this.stripe.v2.core.accountLinks.create({
                account: account.id,
                use_case: {
                    type: 'account_onboarding',
                    account_onboarding: {
                        refresh_url: `https://pindder-web.onrender.com/`,
                        return_url: `https://pindder-web.onrender.com/`
                    }
                }
            });

            // generate login link for tailors to access their stripe express dashboard to view transactions
            const login_link = await this.stripe.accounts.createLoginLink(account.id);

            // save stripe connect express account details to DB
            const stripeAccount = await this.stripeAccountModel.create({
                accountId: account.id,
                accountType: account.dashboard,
                owner: user._id,
                metadata: {
                    ...account.configuration
                },
                onboardingLink: account_link.url,
                loginLink: login_link.url
            });

            await this.emailService.sendStripeOnboardingMail(user, stripeAccount);

            this.logger.log('STRIPE_ACCOUNT_CREATED::', stripeAccount);
            return stripeAccount;
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    async retrieveStripeAccount(user: any) {
        try {
            const [tailor, brand] = await Promise.all([
                this.tailorModel.findById(user.sub),
                this.brandModel.findOne({ admin: user.sub })
            ]);

            if(!tailor || !brand) {
                throw new NotFoundException('Please setup your brand on pindder to activate your payment account!');
            }

            let stripeAcct = await this.stripeAccountModel.findOne({ owner: tailor._id });

            if(!stripeAcct) {
                stripeAcct = await this.createConnectedAccount(tailor, brand);
                
                if(!stripeAcct) {
                    throw new HttpException(`${stripeAcct}`, HttpStatus.INTERNAL_SERVER_ERROR);
                }
                
                return stripeAcct.onboardingLink; 
            }
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    // EVENTS
    @OnEvent('checkout.session.completed')
    async handleCheckoutSessionCompleted(session: Stripe.CheckoutSessionCompletedEvent) {
        try {
            const sub = session.data.object;
            
            const payment = await this.transactionModel
            .findOneAndUpdate(
                { sessionId: sub.id, status: PaymentStatus.pending },
                { $set: {
                    status: sub.status,
                    paymentIntent: sub.payment_intent,
                    metadata: sub,
                    event: sub
                }},
                { upsert: true, returnDocument: 'after' }
            );

            this.logger.log('SESSION_COMPLETED_EVENT_TRIGGERED::::', {
                eventId: session.id,
                sessionId: sub.id,
                transactionId: payment?._id,
                status: payment?.status,
            });
            return;
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('invoice.payment_succeeded')
    async handleInvoicePaymentSucceeded(payload: Stripe.InvoicePaymentSucceededEvent) {
        try {
            const transaction = await this.transactionModel
            .findOneAndUpdate(
                { paymentIntent: payload.id },
                { 
                    $set: {
                        status: payload.data.object.status,
                        event: payload
                    },
                    $setOnInsert: {

                    }
                },
                { upsert: true, returnDocument: 'after' }
            );

            if(!transaction) {
                this.logger.log(`Transaction with payment_intent ${payload.id} was not found in the DB!`);
            }

            return;
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('customer.subscription.created')
    async handleCustomerSubscriptionCreated(payload: Stripe.CustomerSubscriptionCreatedEvent) {
        try {
            this.eventEmitter.emit('subscription.created', { subscription: payload, stripe_customer_id: payload.data.object.customer });
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('customer.subscription.deleted')
    async handleCustomerSubscriptionCancelled(payload: Stripe.CustomerSubscriptionDeletedEvent) {
        try {
            this.eventEmitter.emit('subscription.cancelled', { subscription: payload, stripe_customer_id: payload.data.object.customer });
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('stripe.customer.create')
    async createStripeCustomer(user: Tailor | User | Client) {
        try {
            const customer = await this.stripe.customers.create({
                email: user.email,
                name: user.fullname, // Use 'name' or 'individual_name' depending on API version
                phone: `${user.countryCode}${user.tel}`,
                description: user instanceof Client ? 'CLIENT' : user.accountType,
                metadata: {
                    userId: user._id.toString(),
                    role: user instanceof Client ? 'CLIENT' : user.accountType
                }
            });

            
            this.logger.log(`NEW_STRIPE_CUSTOMER:: ${customer.id}`);

            if(user instanceof Client) { 
                this.eventEmitter.emit('client.stripe.customer.created', {client_id: user._id.toString(), stripeCustomerId: customer.id });
            } else {
                this.eventEmitter.emit('account.stripe.customer.created', { accountType: user.accountType, user_id: user._id.toString(), stripeCustomerId: customer.id });
            }
            return customer.id;
        } catch (error: any) {
            this.logger.error('Failed to create Stripe customer:', error);
            return;
        }
    }
}
