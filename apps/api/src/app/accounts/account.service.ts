import { Injectable, InternalServerErrorException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CreateAccountDto } from './dto/create-account.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { Model } from 'mongoose';
import { User } from '../users/schemas/user.schema';
import { Brand } from '../brands/schemas/brand.schema';
import { CreateTailorDto } from '../tailors/dto/create-tailor.dto';
import { filter, map, Subject } from 'rxjs';
import { OnEvent } from '@nestjs/event-emitter';
import { AccountStatus, AccountTypes, IResponse } from '@pindder/contracts';

@Injectable()
export class AccountService {
  private logger = new Logger(AccountService.name);
  private accountUpdate$ = new Subject<Tailor | User>();

  constructor(
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Brand.name) private readonly brandModel: Model<Brand>
  ) {}

  @OnEvent('stream.profile.update')
  emitAccountUpdate(account: Tailor | User) {
    this.logger.log(`Emitting account update for account ID: ${account._id}`);
    this.accountUpdate$.next(account);
  }

  streamAccountUpdates(userId: string) {
    this.logger.log(`Streaming account updates for userId: ${userId}`);
    return this.accountUpdate$.asObservable().pipe(
      filter((account) => account._id.toString() === userId),
      map((account) => ({
        data: account
      } as MessageEvent)),
    );
  }

  create(createAccountDto: CreateAccountDto) {
    return 'This action adds a new account';
  }

  findAll() {
    return `This action returns all account`;
  }

  async findOne(id: string) {
    try {
      let account = await this.tailorModel
      .findById(id)
      .populate('bankDetail')
      .populate('subscription')
      .populate('sub')
      .exec();

      if(!account) {
        account = await this.userModel.findById(id);
      } 

      if(!account) {
        account = await this.brandModel.findById(id);
      }

      if(!account) {
        throw new UnauthorizedException();
      }

      return {
        status: 200,
        message: 'Profile Information',
        account: account
      }
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
    return `This action returns a #${id} account`;
  }

  async update(id: string, data: CreateTailorDto) {
    try {
      const updated = await this.tailorModel
      .findByIdAndUpdate(
        id, 
        { $set: 
          { 
            fullname: `${data.firstname} + " " + ${data.lastname}`, 
            ...data
          }
        }, 
        { upsert: true, returnDocument: 'after' }
      );
      this.logger.log(updated);
      
      return updated;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async remove(user: any) {
    try {
      let account: Tailor | User | null = null;

      if(user.acctType === AccountTypes.TAILOR) {
        account = await this.tailorModel
        .findByIdAndUpdate(
          user.sub, 
          { $set: { 
            deletedAt: new Date(), 
            status: AccountStatus.DELETED 
          }}, 
          { upsert: true, returnDocument: 'after' }
        )
        .exec();
      } else if(user.acctType === AccountTypes.USER) {
        account = await this.userModel
        .findByIdAndUpdate(
          user.sub, 
          { $set: { 
            deletedAt: new Date(), 
            status: AccountStatus.DELETED 
          }}, 
          { upsert: true, returnDocument: 'after' }
        )
        .exec();
      }

      if(!account) {
        throw new NotFoundException(`User account not found!`);
      }
      
      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Account Deleted Successfully!',
        data: account
      };

      return res;
    } catch(error: any) {
      this.logger.log(error);
      throw new InternalServerErrorException(error);
    }
  }
}
