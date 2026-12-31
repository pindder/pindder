import { Injectable, InternalServerErrorException, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Transaction, TransactionDocument } from './schemas/transaction';
import { Model, Types } from 'mongoose';
import { AccountTypes, IResponse, PaymentStatus } from '@pindder/contracts';
import { AuthUserDto } from '../auth/dto/authUser.dto';

@Injectable()
export class PaymentService {
    private logger = new Logger(PaymentService.name);

    constructor(
        @InjectModel(Transaction.name) private readonly  transactionModel: Model<TransactionDocument>
    ) {}

    async getTransactions(user: AuthUserDto, page = 1, limit = 20, last_id?: string, status?: string) {
        try {
            const filter: Record<string, unknown> = {};

            if(last_id) {
                filter._id = { lt: new Types.ObjectId(last_id)}
            }

            if(user.acctType !== AccountTypes.ADMIN) {
                filter.$or = [
                    { tailor: user.sub },
                    { client: user.sub }
                ];
            }

            const [ totalTransactions, transactions ] = await Promise.all([
                this.transactionModel.countDocuments({...filter, status: { $ne: PaymentStatus.expired }}),
                this.transactionModel
                .find({...filter, status: { $ne: PaymentStatus.expired }})
                // .populate('tailor')
                // .populate('client')
                // .populate('service')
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

            if(res.meta?.hasNextPage && transactions.length) {
                res.meta.nextCursor = transactions[transactions.length -1]._id.toString()
            }
            
            return res;
        } catch(error: any) {
            this.logger.error('error');
            throw new InternalServerErrorException(error);
        }
    }

    async getTransaction(transaction_id: string, user: AuthUserDto) {
        try {

            const transaction = await this.transactionModel
                .findOne({ 
                    _id: transaction_id, 
                    status: { $ne: PaymentStatus.expired },
                    $or: [
                        { tailor: user.sub },
                        { client: user.sub }
                    ] 
                })
                .populate('tailor')
                .populate('client')
                .populate('service')
                .exec();

            if(!transaction) {
                throw new UnauthorizedException(`You do not have permission to view this transaction.`)
            }

            const res: IResponse<Transaction> = {
                statusCode: 200,
                msg: 'Transaction Detail',
                data: transaction as Transaction,
            };

            return res;
        } catch(error: any) {
            this.logger.error('error');
            throw new InternalServerErrorException(error);
        }
    }
}
