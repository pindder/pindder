import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateBankDetailDto } from './dto/create-bank-detail.dto';
import { UpdateBankDetailDto } from './dto/update-bank-detail.dto';
import { InjectModel } from '@nestjs/mongoose';
import { BankDetail } from './schema/bank-detail.schema';
import { Model } from 'mongoose';
import { IResponse } from '@pindder/contracts';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { Bank } from '../payments/schemas/bank';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BankDetailService {
  private logger = new Logger(BankDetailService.name);

  constructor(
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(BankDetail.name) private readonly bankModel: Model<BankDetail>,
    @InjectModel(Bank.name) private readonly banksModel: Model<Bank>,
    private readonly eventEmitter: EventEmitter2
  ) {}

  async create(createBankDetailDto: CreateBankDetailDto, user: any) {
    try {
      if(!createBankDetailDto.accountName && !createBankDetailDto.accountNo) {
        throw new BadRequestException('All fields are required!');
      }

      const tailor = await this.tailorModel.findById(user.sub).lean();

      if(!tailor) {
        throw new NotFoundException(`User not found!`);
      }

      const newBank = new this.bankModel(createBankDetailDto);

      newBank.tailor = tailor._id;

      const bank = await this.banksModel.findOne({ code: createBankDetailDto.sortCode });

      if(!bank) {
        throw new NotFoundException(`Bank not found!`);
      }

      newBank.bank = bank._id;
      newBank.bankName = bank.name;

      await newBank.save();
      
      const updated = await this.tailorModel.findByIdAndUpdate(
        tailor._id, 
        { $set: 
          { bankDetail: newBank._id } 
        }, 
        { returnDocument: 'after', upsert: true}
      );

      this.eventEmitter.emit('stream.profile.update', updated);
      this.eventEmitter.emit('subaccount.create', {tailor: tailor, accountDetail: newBank, bank: bank});

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Payout account added successfully',
        data: newBank
      };
      
      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async findAll() {
    try {
      const bankDetails = await this.bankModel.find().populate('bank').exec();

      if(!bankDetails) {
        throw new NotFoundException(`No bank detail has been created!`);
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'List of Account Details',
        data: bankDetails
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async findOne(id: string) {
    try {
      const bankDetail = await this.bankModel.findById(id).populate('bank').exec();

      if(!bankDetail) {
        throw new NotFoundException(`The account detail was not found!`);
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Account Detail',
        data: bankDetail
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async search(user: string) {
    try {
      const bankDetails = await this.bankModel.find({
        $or: [
          { tailor: user }
        ]
      }).lean();

      if(!bankDetails || bankDetails.length < 1) {
        throw new NotFoundException(`No matching detail found!`);
      }

      const res: IResponse<any[]> = {
        statusCode: 200,
        msg: 'List of banks',
        data: bankDetails
      }

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async update(id: string, updateBankDetailDto: UpdateBankDetailDto, user: any) {
    try {
      const bankDetail = await this.bankModel.findByIdAndUpdate(
        id, {...updateBankDetailDto},
        { returnDocument: 'after', new: true }
      );

      if(!bankDetail) {
        throw new NotFoundException(`Account detail not found!`);
      }

      const updated = await this.tailorModel.findByIdAndUpdate(user.sub, { $set: { bankDetail: bankDetail._id } });

      this.eventEmitter.emit('stream.profile.update', updated);

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Account detail updated successfully!',
        data: bankDetail
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  async remove(id: string, user: any) {
    try { 
      const bankDetail = await this.bankModel.findByIdAndDelete(id);

      if(!bankDetail) {
        throw new NotFoundException(`The provided account was not found!`);
      }

      const updated = await this.tailorModel.findByIdAndUpdate(
        user.sub, 
        { $set: 
          { bankDetail: null } 
        }, 
        { returnDocument: 'after', upsert: true}
      );

      this.eventEmitter.emit('stream.profile.update', updated);

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Account deleted successfully!',
        data: bankDetail
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  } 
}
