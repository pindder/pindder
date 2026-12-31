import { HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, NotAcceptableException, NotFoundException } from '@nestjs/common';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Brand } from './schemas/brand.schema';
import { Model } from 'mongoose';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { AccountStatus, IResponse } from '@pindder/contracts';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { toSlug } from '../shared/helpers';

@Injectable()
export class BrandService {
  private logger = new Logger(BrandService.name);
  private accountStream: any;

  constructor(
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(Brand.name) private readonly brandModel: Model<Brand>,
    private readonly eventEmitter: EventEmitter2
  ) {}

  moduleInit() {
    // This method can be used to initialize any necessary resources or start background tasks
    this.logger.log('AccountService initialized');
    this.accountStream = this.tailorModel.watch([], { fullDocument: 'updateLookup' });
    this.accountStream.on('change', (change: any) => {
      if (change.operationType === 'update') {
        const updatedFields = change.updateDescription?.updatedFields;
        if (updatedFields) {
          const updatedAccount = change.fullDocument;
          this.eventEmitter.emit('stream.profile.update', updatedAccount);
        }
      }
    });
  }

  async create(createBrandDto: CreateBrandDto, user: unknown) {
    try {
      const tailor = await this.tailorModel.findById(user);

      if(!tailor) {
        throw new NotFoundException(`Account not found!`);
      }

      if(tailor && tailor.status === AccountStatus.SUSPENDED) {
        throw new NotAcceptableException(`This account cannot create a brand at this time. Please contact admin for support!`);
      }

      const createdBrand = new this.brandModel(createBrandDto);
      if(!createBrandDto.email) {
        createdBrand.email = tailor.email;
      }
      createdBrand.admin = tailor._id;

      const slug = toSlug(createdBrand.name);
      if (!slug) {
        this.logger.warn(`Generated empty slug for brand ${createdBrand.name};`);
      }
      
      await createdBrand.save();

      this.eventEmitter.emit('brand.created', { brand: createdBrand, tailor: tailor });

      const res: IResponse<Brand> = {
        statusCode: 200,
        msg: 'Congratulations! Your brand is now on pindder.',
        data: createdBrand
      };

      return res;
    } catch(error: unknown) {
      console.log(error, typeof error);
      throw new InternalServerErrorException(error);
    }
  }

  async findAll() {
    try {
      const [brands, totalBrands] = await Promise.all([
        this.brandModel
        .find()
        .limit(20)
        .sort({ createdAt: -1 })
        .exec(),
        this.brandModel.countDocuments()
      ]);

      if(brands.length === 0) {
        throw new NotFoundException()
      }

      const res: IResponse<any[]> = {
        statusCode: 200,
        msg: 'List of available brands on pindder',
        data: brands,
        meta: {
          limit: 20,
          totalPages: totalBrands / 20,
          hasNextPage: true,
          hasPreviousPage: true,
          total: totalBrands,
          page: 1
        }
      };

      return res;
    } catch(error: unknown) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  async findOne(id: string) {
    try {
      const brand = await this.brandModel
      .findOne({ $or: [
          { admin: id },
          { _id: id }
        ] 
      })
      .populate('admin')
      .select('-__v')
      .exec();

      if(!brand) {
        throw new HttpException('', HttpStatus.NOT_FOUND);
      }

      const res: IResponse<any> = {
        statusCode: 200,
        msg: "Business details",
        data: brand
      };

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(error);
    }
  }

  async update(id: string, updateBrandDto: UpdateBrandDto, user_id: string) {
    try {
      const tailor = await this.tailorModel.findById(user_id);

      if(!tailor) {
        throw new NotFoundException(`Account not found!`);
      }

      if(tailor && tailor.status === AccountStatus.SUSPENDED) {
        throw new NotAcceptableException(`This account cannot update a brand at this time. Please contact admin for support!`);
      }

      const slug = toSlug(updateBrandDto.name!);
      if (!slug) {
        this.logger.warn(`Generated empty slug for brand ${updateBrandDto.name};`);
      }

      const brand = await this.brandModel
      .findByIdAndUpdate(
        id, 
        { $set: {
          ...updateBrandDto,
          slug: slug,
        }}, 
        { returnDocument: 'after', upsert: true }
      );

      this.eventEmitter.emit('brand.updated', { brand: brand, tailor: tailor });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Business details updated successfully.',
        data: brand
      };

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(error);
    }
  }

  remove(id: number) {
    return `This action removes a #${id} brand`;
  }

  @OnEvent('brand.updated')
  @OnEvent('brand.created')
  async handleTailorUpdate(payload: { brand: Brand, tailor: Tailor }) {
    const { brand, tailor } = payload;
    try {
      if (!tailor?._id || !brand?.name) {
        this.logger.warn(
          `Skipping catalogUrl sync due to missing tailorId or brand name (tailorId=${tailor?._id}, brandId=${brand?._id})`,
        );
        return;
      }

      const catalogUrl = `https://pindder-web.onrender.com/catalogs/${brand.slug}`;
      const updated = await this.tailorModel
        .findByIdAndUpdate(
          tailor._id, 
          { $set: { brand: brand._id, catalogUrl: catalogUrl } }, 
          { upsert: true, returnDocument: 'after' }
        ).exec();

      if (!updated) {
        this.logger.warn(
          `Failed to update catalogUrl: tailor ${tailor._id} not found (brandId=${brand._id})`,
        );
      }
      
      // Emit the brand update to the RxJS stream
      this.logger.log(`Emitting brand update for tailor ${tailor._id} and brand ${brand._id}`);
      this.eventEmitter.emit('stream.profile.update', tailor);
    
      return;
    } catch(error: any) {
      this.logger.error(error);
      return;
    }
  }
}
