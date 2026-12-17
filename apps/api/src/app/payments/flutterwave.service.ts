import { HttpService } from '@nestjs/axios';
import { BadRequestException, HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RawAxiosHeaders } from 'axios';
import { catchError, firstValueFrom, throwError } from 'rxjs';
import forge from 'node-forge';
import { AccountTypes, IResponse, PaymentStatus } from '@pindder/contracts';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../users/schemas/user.schema';
import { Client } from '../clients/schemas/client.schema';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { Order } from '../orders/schemas/order.schema';
import { Model } from 'mongoose';
import { Bank } from './schemas/bank';
import { RedisService } from '../shared/redis.service';
import { BankDetail } from '../bank-details/schema/bank-detail.schema';
import { AxiosError } from 'axios';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Transaction } from './schemas/transaction';
import { generateCode } from '../shared/helpers';
import { Types } from 'mongoose';
import { CreateTransactionDto } from './dto/create-transaction.dto';
// import axios from 'axios';

@Injectable()
export class FlutterwaveService {
    private logger = new Logger(FlutterwaveService.name);
    private clientSecret: string;
    private flw_url: string;

    private header: RawAxiosHeaders;

    constructor(
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Order.name) private readonly orderModel: Model<Order>,
        @InjectModel(Client.name) private readonly clientModel: Model<Client>,
        @InjectModel(Bank.name) private readonly bankModel: Model<Bank>,
        @InjectModel(BankDetail.name) private readonly banksModel: Model<BankDetail>,
        @InjectModel(Transaction.name) private readonly transactionModel: Model<Transaction>,
        private readonly http: HttpService,
        private readonly configService: ConfigService,
        private readonly redisService: RedisService,
        private readonly eventEmitter: EventEmitter2 
    ) {
        this.clientSecret = this.configService.getOrThrow<string>('FLW_SK');
        this.flw_url = this.configService.getOrThrow<string>('FLW_URL');

        this.header = {
            Authorization: `Bearer ${this.clientSecret}`,
            "Content-Type": "application/json"
        }

        if(!this.clientSecret || !this.flw_url) {
            this.logger.warn('');
        }
    }

    async encrypt(encryptionKey: string, payload: unknown) {
        const text = JSON.stringify(payload);
        // const forge = require("node-forge");
        const cipher = forge.cipher.createCipher(
            "3DES-ECB",
            forge.util.createBuffer(encryptionKey)
        );
        cipher.start({iv: ""});
        cipher.update(forge.util.createBuffer(text, 'utf8'));
        cipher.finish();
        const encrypted = cipher.output;
        return forge.util.encode64(encrypted.getBytes());
    }

    async checkout(order_id: string, user: any) {
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

        try {
            const { status, transaction } = await this.hasPendingTransaction(order_id);

            if(status && transaction) {
                return { data: { link: transaction.checkoutUrl }};
            }

            let client: User | Client | null;
            let totalAmount = 0;

            const order = await this.orderModel.findById(order_id);

            if(!order) {
                return new NotFoundException()
            }

            // check if vendor has bank account associated
            const bank = await this.banksModel.findOne({ tailor: order.tailor });

            if(!bank) {
                throw new HttpException('You are yet to provide your payout details.', HttpStatus.FAILED_DEPENDENCY);
            }

            if(user.accountType === AccountTypes.USER) {
                client = await this.userModel.findById(user.sub);
            } else {
                client = await this.clientModel.findById(order.client);
            }

            if(!client) {
                return new NotFoundException();
            }
            
            order.styles.forEach((style: any) => {
                totalAmount += style.amount;
            }); 

            //const transaction = await this.transactionModel.findOne({ tx_ref: order.orderId });
            const ref = generateCode(16, true);

            const response = await firstValueFrom(
                this.http.post(
                    `${this.flw_url}/payments`, 
                    JSON.stringify(
                        {
                            "amount": totalAmount,
                            "tx_ref": ref,
                            "currency": "NGN",
                            "redirect_url": `https:/pindder-web.onrender.com/app/order/${order._id}`,
                            "customer": {
                                "email": client.email,
                                "phone_number": client instanceof Client ? client.phoneNo : client.countryCode + client.tel,
                                "name": client.fullname
                            },
                            "customizations": {
                                "title": "Pindder Payment",
                                "logo": "http://www.piedpiper.com/app/themes/joystick-v27/images/logo.png"
                            },
                            "payment_options": "card, ussd, mobilemoneyghana",
                            "configuration": {
                                "session_duration": 30,
                                "max_retry_attempt": 5
                            },
                            "link_expiration": expiresAt.toISOString(),
                            "subaccounts": [
                                {
                                    "id": bank.meta?.subaccount_id,
                                    ...(totalAmount >= 1000000 ? { 
                                        "transaction_charge_type": "flat",
                                        "transaction_charge": 5000, 
                                        // when transaction amount is more than or exactly a million charge 5000 for the transaction
                                    } : {
                                        "transaction_charge_type": "percentage",
                                        "transaction_charge": '0.02' // when transaction amount is less than a million charge 2% for the transaction
                                    })
                                }
                            ],
                            // "meta": {
                                
                            // }
                        }
                    ),
                    { timeout: 20000, headers: this.header}
                )
            );

            const data = await response.data;

            const new_transaction: CreateTransactionDto = {
                amount: totalAmount.toString(),
                checkoutUrl: data.data.link,
                tailor: order.tailor._id.toString(),
                client: order.client._id.toString(),
                type: 'order',
                service: order._id.toString(),
                txref: ref,
                provider: 'flutterwave',
                expiresAt: expiresAt.toISOString()
            }

            this.eventEmitter.emit('transaction.created', new_transaction);

            return data;
        } catch(error:any) {
            this.logger.error('Flutterwave payment initialization failed', {
                code: error?.code,
                message: error?.message,
                status: error?.response?.status,
                data: error?.response?.data,
                txRef: order_id,
            });
            throw error;
        }
    }

    async hasPendingTransaction(order: any) {
        try {
            const transaction = await this.transactionModel.findOne({ service: order, status: 'pending' }).exec();

            if(!transaction) {
                return { status: false }
            }

            if(transaction && transaction.expiresAt && transaction.expiresAt <= new Date()) {
                transaction.status = 'expired';
                await transaction.save();

                return { status: false }
            }

            return { status: true, transaction: transaction };
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    async getTransactions(acct_id: string, page = 1, limit = 20, last_id?: string) {
        try {
            const filter: Record<string, unknown> = {};

            filter.$or = [
                { tailor: acct_id },
                { client: acct_id }
            ];
            if(last_id) {
                filter._id = { lt: new Types.ObjectId(last_id)}
            }

            const [ totalTransactions, transactions ] = await Promise.all([
                this.transactionModel.countDocuments(filter),
                this.transactionModel
                .find(filter)
                .populate('tailor')
                .populate('client')
                .populate('service')
                .limit(limit)
                .sort({ createdAt: -1 })
                .exec()
            ]);

            const res: IResponse<Transaction[]> = {
                statusCode: 200,
                msg: 'List of transactions',
                data: transactions,
                meta: {
                    limit: limit,
                    page: page,
                    total: totalTransactions,
                    hasNextPage: totalTransactions > limit ? true : false,
                    hasPreviousPage: page > 1 ? true : false,
                    totalPages: totalTransactions > limit ? Math.ceil(totalTransactions / limit) : 1
                }
            };

            return res;
        } catch(error: any) {
            this.logger.error('error');
            throw new InternalServerErrorException(error);
        }
    }

    async fetchBanks() {
        try {
            const redisInitialized = this.redisService.isInitialized();

            if(!redisInitialized) {
                const banks = await this.fetchBanksList();
                
                return banks;
            }

            const cached = await this.redisService.getCachedResponse('banks');
        
            if(cached !== null) {
                this.logger.log('CACHE_HIT_BANKS_LIST');
                return cached;
            }
            
            this.logger.log('CACHE_MISS_BANKS_LIST');

            const banks = await this.fetchBanksList();

            if(banks.length > 0) {
                // cache banks list to redis if redis is initialized
                await this.redisService.setCachedResponse('banks', banks);
            }
            

            // return list of banks to client
            return banks;
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    async fetchBanksList() {
        try {
            // First check if banks already exist in DB
            const banks = await this.bankModel.find().sort({
                name: 'asc'
            });                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             

            if(!banks || banks.length == 0) {
                // If not banks retrieve banks list from flutterwave
                const response = await firstValueFrom(this.http.get(
                    `${this.flw_url}/banks/NG`,
                    { timeout: 20000, headers: this.header}
                ));
                
                // Emit event to persist banks in DB
                this.eventEmitter.emit('banks.persist', response.data.data);
                
                // Return retrieved banks list
                return response.data.data;
            }

            return banks; // If banks have already been fetched before return it to client
        } catch(error: any) {
            this.logger.error(error);
        }
    }

    async fetchBalance() {
        try {
            const response = await firstValueFrom(this.http.get(`${this.flw_url}/`, this.header));

            this.logger.log(response);
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    // FLUTTERWAVE SERVICE EVENTS
    @OnEvent('transaction.created')
    async handleCreateTransaction(payload: CreateTransactionDto) {
        try {
            const newTransaction = await this.transactionModel.create(payload);

            this.logger.log('Transaction initiated:', newTransaction);
            return;
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('banks.persist')
    async handlePersistBanks(data: any) {
        await this.bankModel.insertMany(data);
        this.logger.log(`BANKS_PERSISTED_TO_DB`);
    }

    @OnEvent('subaccount.create')
    async createSubAccount(paylod: { tailor: Tailor, accountDetail: BankDetail, bank: Bank }) {
        const { tailor, accountDetail, bank } = paylod;
        try {
            const data = {
                account_bank: String(bank.code),
                account_number: String(accountDetail.accountNo),
                business_name: accountDetail.accountName,
                country: 'NG',
                split_type: 'percentage',
                split_value: '0.02',
                business_mobile: `0${tailor.tel}`,
                business_email: tailor.email,
                business_contact: tailor.fullname,
            };

            const response = await firstValueFrom(
                this.http
                    .post(`${this.flw_url}/subaccounts`, data, {
                        timeout: 20000,
                        headers: this.header,
                    })
                    .pipe(
                        catchError((err: AxiosError) => {
                            const flwBody = err.response?.data;
                            this.logger.error(
                            `Flutterwave subaccount error (${err.response?.status ?? 'unknown'}): ${JSON.stringify(flwBody)}`,
                            );
                            return throwError(
                            () =>
                                new BadRequestException(
                                flwBody ?? 'Flutterwave subaccount creation failed',
                                ),
                            );
                        }),
                    ),
            );

            this.logger.log(
            `Flutterwave subaccount created: ${JSON.stringify(response.data.data)}`,
            );
            
            await this.bankModel.findByIdAndUpdate(accountDetail._id, { $set: { meta: response.data.data }}, { new: true });
            return 

        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    // FLUTTERWAVE WEBHOOK EVENTS
    @OnEvent('charge.completed')
    async handleChargeCompleted(payload: any) {
        try {
            await this.transactionModel
            .findOneAndUpdate(
                { txRef: payload.tx_ref, status: { $eq: 'pending' }},
                { $set: 
                    {
                        status: payload.status === 'successful' ? PaymentStatus.succeeded : PaymentStatus.failed,
                        metadata: payload
                    }
                },
                { upsert: true, returnDocument: 'after' }
            );

            this.logger.log(`Flutterwave payment completed::`, payload);
            return;
        } catch(error: any) {
            this.logger.error(error);
            return;
        }
    }

    @OnEvent('subscription.cancelled')
    async handleSubscriptionCancelled(data: any) {
        this.logger.log(`Handling failed subscription payment for tx_ref=${data.tx_ref}`);
    }
}
