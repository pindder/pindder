import { Injectable, InternalServerErrorException, Logger, NotAcceptableException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CreateDesignDto } from './dto/create-design.dto';
import { UpdateDesignDto } from './dto/update-design.dto';
import { InjectModel } from '@nestjs/mongoose';
import { Design, DesignDocument } from './schemas/design.schema';
import { Model, QueryFilter } from 'mongoose';
import { AccountTypes, DataTypes, DataTypesIcon, IResponse, NotificationActions } from '@pindder/contracts';
import { NotificationService } from '../notifications/notification.service';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { User } from '../users/schemas/user.schema';
import { CloudinaryService } from '../shared/cloudinary-service.service';
import { Brand } from '../brands/schemas/brand.schema';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { EmailService } from '../shared/email.service';
import { Types } from 'mongoose';
import { AuthUserDto } from '../auth/dto/authUser.dto';

@Injectable()
export class DesignService {
  private logger = new Logger(DesignService.name);
  
  constructor(
    @InjectModel(Design.name) private readonly designModel: Model<DesignDocument>,
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Brand.name) private readonly brandModel: Model<Brand>,
    private readonly notificationService: NotificationService,
    private readonly emailService: EmailService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly eventEmitter: EventEmitter2
  ) {}

  async create(createDesignDto: CreateDesignDto, user: any) {
    try {
      const newDesign = new this.designModel(createDesignDto);

      if(user.accountType === AccountTypes.USER) {
        const customer = await this.userModel
        .findById(user._id)
        .select('fullname firstname lastname email countryCode tel accountType username')
        .lean();

        if(!customer) {
          throw new UnauthorizedException();
        }

        newDesign.client = customer;
      }

      const [brand, tailor] = await Promise.all([
        this.brandModel.findOne({ admin: user.acctType ? user.sub : createDesignDto.tailor }),
        this.tailorModel.findById(user.acctType ? user.sub : createDesignDto.tailor )
        .select('fullname firstname lastname email countryCode tel accountType username')
      ]);

      if(!tailor) {
        throw new NotFoundException(`The designer account was not found!`);
      }

      if(!brand) {
        throw new NotAcceptableException(`Create your brand on Pindder, to allow you create your styles!`);
      }

      newDesign.tailor = tailor;
      newDesign.brand = brand;
      newDesign.owner = user.acctType ? AccountTypes.TAILOR : AccountTypes.USER;

      await newDesign.save();

      if(user.accountType) {
        this.eventEmitter.emit('design.created', newDesign._id);
      }

      await this.notificationService.create({
        initiator: user.acctType ? newDesign.tailor._id : user._id,
        dependent: null,
        type: DataTypes.DESIGN,
        action: NotificationActions.STYLE_CREATED,
        icon: DataTypesIcon.DESIGN,
        title: 'New Style',
        message: `${newDesign.name} has been created.`,
        data: {
          ...newDesign,
        },
      });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Your style was added successfully.',
        data: newDesign
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findAll(page = 1, limit = 20, last_id?: string, user?: AuthUserDto,) {
    try {
      const filter: Record<string, unknown> = {};
            
      if(last_id) {
        filter._id = { lt: new Types.ObjectId(last_id)}
      }

      if(user) {
        filter.$or = [
          { 'tailor._id': new Types.ObjectId(user?.sub) },
          { 'client._id': new Types.ObjectId(user?.sub) },
          { 'tailor._id': user },
          { 'client._id': user }
        ];
      } else {
        filter.catalogDisplay = true;
        filter.owner = AccountTypes.TAILOR;
      }

      const [designs, totalDesigns] = await Promise.all([
        this.designModel
          .find(filter)
          .limit(limit)
          .select('name images featured catalogDisplay type amount')
          .sort({ createdAt: -1 })
          .exec(),
        this.designModel
          .countDocuments(filter)
          .exec()
      ]);

      const res: IResponse<any[]> = {
        statusCode: 200,
        msg: 'List of styles',
        data: designs,
        meta: {
          limit: limit,
          page: page,
          total: totalDesigns,
          hasNextPage: page * limit <=  totalDesigns ? true : false,
          hasPreviousPage: page > 1 ? true : false,
          totalPages: totalDesigns > limit ? totalDesigns / limit : page
        }
      }

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findCatalogs(id: string, limit = 25, page = 1) {
    try{
      const brand = await this.brandModel
      .findOne({ $or: [ { name: id }, { slug: id.toLowerCase() } ]})
      .populate('admin', 'fullname firstname lastname username email profileImg catalogUrl countryCode tel')
      .lean();

      if(!brand) {
        throw new NotFoundException(`No brand associated with this designer`);
      }

      const filter: Record<string, unknown> = {};

      filter.catalogDisplay = true;
      filter.$or = [
        { 'tailor._id': brand.admin._id },
        { 'tailor._id': new Types.ObjectId(brand.admin._id) },
        { 'brand._id': brand._id },
        { 'brand_id': new Types.ObjectId(brand._id) }
      ];

      const [totalCatalogs, catalogs] = await Promise.all([
        this.designModel.countDocuments(filter),       
        this.designModel
        .find(filter)
        .limit(limit)
        .sort({ createdAt: -1 })
      ]);

      if(!catalogs || totalCatalogs === 0) {
        throw new NotFoundException(`No catalog found for this designer`);
      }

      const res: IResponse<any[]> = {
        statusCode: 200,
        msg: `List of ${id} catalogs`,
        data: catalogs,
        brandInfo: brand,
        meta: {
          total: totalCatalogs,
          hasNextPage: totalCatalogs > limit,
          hasPreviousPage: page > 1,
          totalPages: Math.ceil(totalCatalogs / limit),
          page: page
        }
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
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
            { name: searchRegex },
            { description: searchRegex },
            { type: searchRegex },
            { note: searchRegex },
          ],
        },
      ];

      if (user?.sub && Types.ObjectId.isValid(user.sub)) {
        const userId = new Types.ObjectId(user.sub);
        conditions.push({
          $or: [
            { 'client._id': new Types.ObjectId(userId) },
            { 'tailor._id': new Types.ObjectId(userId) }
          ],
        });
      }

      const designFilter: QueryFilter<Design> = {
        $and: conditions,
      };

      const designs = await this.designModel
      .find(designFilter)
      .populate('client')
      .populate('tailor')
      .exec();

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'List of styles',
        data: designs
      }

      return res;

    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async findOne(id: string) {
    try {
      const design = await this.designModel.findById(id);

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Design retrieval successful.',
        data: design
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async update(id: string, updateDesignDto: UpdateDesignDto, user: any) {
    try {
      let acct: Tailor | User | null = null;

      if(user.acctType === AccountTypes.TAILOR || user.accountType === AccountTypes.TAILOR) {
        const [brand, tailor] = await Promise.all([
          this.brandModel.findOne({ admin: user.sub }).lean(),
          this.tailorModel.findById(user.sub).select('fullname firstname lastname email countryCode tel accountType username').lean()
        ]);

        if(!tailor) {
          throw new NotFoundException(`The designer account was not found!`);
        }

        if(!brand) {
          throw new NotAcceptableException(`Create your brand on Pindder, to allow you create your styles!`);
        }

        acct = tailor;

      } else if(user.accountType === AccountTypes.USER || user.acctType === AccountTypes.USER) {
        acct = await this.userModel.findById(user._id).select('fullname firstname lastname email countryCode tel accountType username').lean();
      }

      if(!acct) {
        throw new UnauthorizedException();
      }

      const design = await this.designModel
      .findByIdAndUpdate(
        id,  
        updateDesignDto, 
        
        { upsert: true, returnDocument: 'after'}
      );

      const res: IResponse<Design> = {
        statusCode: 200,
        msg: 'Style updated successfully',
        data: design
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async remove(id: string) {
    try {
      const design = await this.designModel.findByIdAndDelete(id);

      const res: IResponse<any> = {
        statusCode: 200,
        msg: `${design?.name} style deleted successfully.`,
        data: design
      }

      return res;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async removeDesignImage(id: string, imgUrl: string) {
    try {
      // 1. Await the database query
      const design = await this.designModel.findById(id);

      if (!design) {
        throw new NotFoundException(`Style not found!`);
      }

      // 2. Extract public ID from the stored URL
      const publicId = this.cloudinaryService.extractPublicIdFromUrl(imgUrl);

      // 3. Delete from Cloudinary
      await this.cloudinaryService.deleteImage(publicId);

      // 4. Remove ONLY this specific image URL from the 'images' array in MongoDB
      await this.designModel.findByIdAndUpdate(id, {
        $pull: { images: imgUrl },
      });

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'image deleted successfully!',
      }

      return res;
    } catch(error: any) {
      this.logger.error(error);
      return error;
    }
  }

  @OnEvent('design.created')
  async notifyTailor(id: string) {
    try {
      const design = await this.designModel
      .findById(id)
      .lean()
      .exec();

      if(!design) {
        this.logger.warn('design not found after design created');
        return;
      }

      await this.emailService.sendPersonalizedBatchMail(
        [design.client, design.tailor], 
        `New Style Upload 🎉`,
        design
      );

      return;
    } catch(error: any) {
      this.logger.error(error);
      return;
    }
  }
}
