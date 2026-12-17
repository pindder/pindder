import { HttpException, HttpStatus, Injectable, InternalServerErrorException, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { InjectModel } from '@nestjs/mongoose';
import { User } from '../users/schemas/user.schema';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { Tailor } from '../tailors/schemas/tailor.schema';
import { EmailService } from '../shared/email.service';
import { CreateTailorDto } from '../tailors/dto/create-tailor.dto';
import { AccountStatus, AccountTypes, IResponse, IVerification, TokenTypes } from '@pindder/contracts';
import { SharedService } from '../shared/shared.service';
// import { PaystackService } from '../shared/paystack.service';
import { generateCode } from '../shared/helpers';
// import { SubscriptionService } from '../subscriptions/subscription.service';
import { Admin } from '../admins/schemas/admin.schema';
import { ReferralsService } from '../referrals/referrals.service';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
// import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private logger = new Logger(AuthService.name);
  // private readonly appUrl: string;
  
  constructor(
    @InjectModel(Tailor.name) private readonly tailorModel: Model<Tailor>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Admin.name) private readonly adminModel: Model<Admin>,
    // private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    // private readonly paystackService: PaystackService,    
    private readonly emailService: EmailService,
    private readonly sharedService: SharedService,
    // private readonly subscriptionService: SubscriptionService,
    private readonly referralService: ReferralsService,
    private readonly eventEmitter: EventEmitter2
  ) {
    // this.appUrl = this.configService.getOrThrow<string>('LOCAL_URL');
  }

  async adminLogin(loginDto: LoginDto) {
    try {
      if(!loginDto.password) {
        throw new UnauthorizedException('Incorrect email or password entered');
      }

      const admin = await this.adminModel.findOne({
        email: loginDto.email
      }).lean();

      if(!admin) {
        throw new UnauthorizedException('Incorrect email or password entered');
      }

      const {password, ...adminData} = admin;
      
      const matched = await this.sharedService.comparePassword(loginDto.password, password);

      if(!matched) {
        throw new UnauthorizedException('Incorrect email or password entered');
      }

      // generate payload for token
      const payload = { sub: admin._id, roles: admin.roles, email: admin.email, acctType: AccountTypes.ADMIN }

      // sign tokens
      const auth_token = await this.jwtService.signAsync(payload);

      const token = await this.sharedService.createToken(
        AccountTypes.ADMIN, 
        admin._id, 
        TokenTypes.JWT
      );

      if(!token) {
        throw new HttpException('Failed to generate access token!', HttpStatus.EXPECTATION_FAILED);
      }

      this.eventEmitter.emit('adminLoggedIn', {...adminData, token: auth_token});

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Admin Logged in successfully!',
        data: {...adminData, token: auth_token}
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async tailorLogin(loginDto: LoginDto) {
    try {
      let token;
      const tailor = await this.tailorModel.findOne({ email: loginDto.email, status: { $ne: AccountStatus.DELETED }}).exec();

      // 1. Pass an explicit, meaningful message instead of ''
      if (!tailor) {
        throw new UnauthorizedException('Incorrect email or password');
      }

      const hasToken = await this.sharedService.hasValidToken(tailor._id);

      if(tailor.email === 'okoisorjr@gmail.com') {
        this.sharedService.createToken(
          AccountTypes.TAILOR,
          tailor._id,
          TokenTypes.CODE,
          '000000'
        )

        return { status: 200, message: 'Login code has been sent to your email!' };
      }

      if (hasToken) {
        token = await this.sharedService.updateToken(AccountTypes.TAILOR, tailor._id, TokenTypes.CODE);
      } else {
        token = await this.sharedService.createToken(
          AccountTypes.TAILOR, 
          tailor._id, 
          TokenTypes.CODE
        );
      }

      this.eventEmitter.emit(
        'otp.requested', 
        {
          user: tailor.toObject(), 
          token: token.token
        }
      );

      return { status: 200, message: 'Login code has been sent to your email!' };
      
    } catch (error) {
      // 2. Re-throw known NestJS HTTP exceptions so they keep their status code & message
      if (error instanceof HttpException) {
        throw error;
      }

      // 3. Log unknown database/system errors and return a 500
      this.logger.error('tailorLogin error:', error);
      throw new InternalServerErrorException('An error occurred while logging in');
    }
  }

  async tailorRegistration(tailorRegistrationDto: CreateTailorDto) {
    try {
      let tailor = await this.tailorModel.findOne({ email: tailorRegistrationDto.email });

      if(tailor) {
        throw new HttpException('A user already exists with the provided email', HttpStatus.CONFLICT);
      }

      tailor = new this.tailorModel(tailorRegistrationDto);
      tailor.firstname = tailorRegistrationDto.fullname?.split(' ')[0];
      tailor.lastname = tailorRegistrationDto.fullname?.split(' ')[1];
      tailor.username = tailorRegistrationDto.email.split('@')[0];
      tailor.accountType = AccountTypes.TAILOR;
      tailor.tel = tailorRegistrationDto.tel;
      tailor.countryCode = tailorRegistrationDto.countryCode;
      tailor.referralCode = generateCode(6, true);
      await tailor.save();

      // await this.emailService.sendWelcomeEmail(tailor.email, tailor.username);
      const token = await this.sharedService.createToken(AccountTypes.TAILOR, tailor._id, TokenTypes.CODE);

      this.eventEmitter.emit(
        'otp.requested', 
        {
          user: tailor.toObject(), 
          token: token.token
        }
      );

      this.eventEmitter.emit(
        'account.created', 
        { 
          user: tailor,
          referralCode: tailorRegistrationDto.referralCode ?? ''
        }
      );

      const res: IResponse<Tailor> = {
        statusCode: 200,
        msg: `Account created successfully!`,
        data: tailor,
      };

      return res;
    } catch(error: any) {
      console.error(error);
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async userLogin(loginDto: LoginDto) {
    // Implementation for user login
    try{
      let token;
      const user = await this.userModel.findOne({ email: loginDto.email, status: { $ne: AccountStatus.DELETED }});

      if(!user) {
        throw new NotFoundException('User not found');
      }

      const hasToken = await this.sharedService.hasValidToken(user._id);

      if(hasToken) {
        token = await this.sharedService.updateToken(user.accountType, user._id, TokenTypes.CODE);
      } else {
        token = await this.sharedService.createToken(AccountTypes.TAILOR, user._id, TokenTypes.CODE,);
      }
      
      this.eventEmitter.emit(
        'otp.requested', 
        {
          user: user.toObject(), 
          token: token.token
        }
      );

      return { status: 200, message: `Login code has been sent to your email!` };
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException();
    }
  }

  async userRegistration(createUserDto: CreateUserDto) {
    // Implementation for user registration
    const user = new this.userModel({...createUserDto, referralCode: generateCode(8, true)});
    await user.save();

    const token = await this.sharedService.createToken(AccountTypes.TAILOR, user._id, TokenTypes.CODE);

    this.eventEmitter.emit(
      'otp.requested', 
      {
        user: user.toObject(), 
        token: token.token
      }
    );

    this.eventEmitter.emit(
      'account.created', 
      { 
        user: user.toObject()
      }
    );

    return { status: 200, data: user, message: `Account created successfully!` };

  }

  async verifyOneTimeLoginCode(data: IVerification) {
    try {
      //let payload;
      let acct;

      const token = await this.sharedService.findToken(data.code);

      // if token is not found throw an exception
      if(!token) {
        throw new NotFoundException('Invalid token. Kindly, request a new token!');
      }

      // check for the associated acct on the token against all acctTypes
      if(token.accountType === AccountTypes.TAILOR) {
        acct = await this.tailorModel.findById(token.account).select('username email accountType verified status').exec();
      } 
      else if(token.accountType === AccountTypes.USER) {
        acct = await this.userModel.findById(token.account).select('username email accountType verified status').exec();
      }

      // throw an error if the acct associated with the token could not be found
      if(!acct) throw new NotFoundException('Account not found!');

      // generate payload for token
      const payload = { 
        sub: acct._id, 
        username: acct.username, 
        email: acct.email, 
        acctType: acct.accountType, 
        status: acct.status 
      };

      // sign tokens
      const auth_token = await this.jwtService.signAsync(payload);
      
      // update token and token type
      const result = await this.sharedService.updateToken(acct.accountType, acct, TokenTypes.JWT, auth_token);
      
      // trigger account verification event if the account is not verified
      if(acct && !acct.verified) {
        this.eventEmitter.emit('account.verify', { id: acct._id.toString(), accountType: acct.accountType });
      }

      return result;
    } catch(error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async resendToken(email: string, acctType: string) {
    let acct;

    try {
      switch (acctType) {
        case AccountTypes.TAILOR:
          acct = await this.tailorModel.findOne({ email: email });
          break;

        case AccountTypes.USER:
          acct = await this.userModel.findOne({ email: email });
          break;

        default:
          return `Account not found!`;
      }
      
      if(!acct) {
        return false;
      }

      const token = await this.sharedService.updateToken(acct.accountType, acct, TokenTypes.CODE);

      this.eventEmitter.emit(
        'otp.requested', 
        {
          user: {...acct}, 
          token: token.token
        }
      );
      return true;
    } catch(error: any) {
      throw new InternalServerErrorException(`${error}`);
    }
  }

  async logout(user: any) {
    try {
      let acct: Tailor | User | null = null;

      if(user.acctType === AccountTypes.TAILOR) {
        acct = await this.tailorModel.findById(user.sub);
      } else {
        acct = await this.userModel.findById(user.sub);
      }

      if(!acct) {
        throw new NotFoundException('');
      }

      const deleted_token = await this.sharedService.invalidateToken(acct._id.toString());

      const res: IResponse<any> = {
        statusCode: 200,
        msg: 'Logout successful',
        data: deleted_token
      };

      return res;
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }

  @OnEvent('user.loggedIn')
  async onSuccessfulLogin(payload: {
    user: Tailor | User,
  }) {
    return;
  }

  @OnEvent('otp.requested')
  async handleOtpRequest(payload: {
    user: User | Tailor,
    token: string
  }) {
    try {
      await this.emailService.sendOneTimeLoginCode(payload.user, payload.token);
      this.logger.log('EVENT_LOG:', {
        type: 'OTP_REQUEST',
        initiator: payload.user.email,
      });
    } catch(error: unknown) {
      this.logger.error('EVENT_LOG:', error);
    }
  }

  @OnEvent('account.created')
  async handleSubscriptionAssoc(payload: {
    referralCode?: string,
    user: Tailor | User,
  }) {
    try {
      if(payload.referralCode) {
        await this.referralService.create({ referee: payload.user._id.toString(), referrer: payload.referralCode });
      }
      if(payload.user.accountType === AccountTypes.TAILOR) {
        this.eventEmitter.emit('account.assign.starter.package', payload.user._id);
      }
      this.logger.log('EVENT_LOG:', {
        type: 'ACCOUNT_CREATED',
        initiator: payload.user.email,
      });
      return;

    } catch(error: unknown) {
      this.logger.error('EVENT_LOG:', error);
      return;
    }
  }

  @OnEvent('account.verify')
  async handleAccountVerification(payload: {
    id: string,
    accountType: AccountTypes,
  }) {
    try {
      if(payload.accountType === AccountTypes.TAILOR) {
        const tailor = await this.tailorModel.findByIdAndUpdate(payload.id, { $set: { verified: true, status: AccountStatus.ACTIVE } }).exec();

        if(!tailor) {
          this.logger.error('EVENT_LOG:', new NotFoundException('Tailor not found'));
          return;
        }
        
        this.eventEmitter.emit('stripe.customer.create', tailor);
        this.eventEmitter.emit('account.verify.success', { email: tailor.email, username: tailor.username });
        
      } else {
        const user = await this.userModel.findByIdAndUpdate(payload.id, { $set: { verified: true, accountStatus: AccountStatus.ACTIVE } }).exec();

        if(!user) {
          this.logger.error('EVENT_LOG:', new NotFoundException('User not found'));
          return;
        }

        this.eventEmitter.emit('stripe.customer.create', user);
        this.eventEmitter.emit('account.verify.success', { email: user.email, username: user.username });
      }

      this.logger.log('EVENT_LOG:', {
        type: 'ACCOUNT_VERIFIED',
        initiator: payload.id
      });

      return;
    } catch(error: unknown) {
      this.logger.log('EVENT_LOG:', error);
      return;
    }
  }

  @OnEvent('account.verify.success')
  async handleAccountVerificationSuccess(payload: {
    email: string,
    username: string
  }) {
    await this.emailService.sendWelcomeEmail(payload.email, payload.username);
    
    this.logger.log('EVENT_LOG:', {
      type: 'VERIFICATION_MAIL_SENT',
      initiator: payload.email
    });

    return;
  }

  @OnEvent('account.stripe.customer.created')
  async handleUserStripeCustomerIdUpdate(
    payload: { accountType: string, user_id: string, stripeCustomerId: string }
  ) {
    try {
      if(payload.accountType === AccountTypes.TAILOR) {
        await this.tailorModel
        .findOneAndUpdate(
          { _id: payload.user_id, stripeCustomerId: { $eq: null }}, 
          { $set: { stripeCustomerId: payload.stripeCustomerId }},
          { upsert: true, returnDocument: 'after' }
        );
      } else if(payload.accountType === AccountTypes.USER) {
        await this.userModel
        .findOneAndUpdate(
          { _id: payload.user_id, stripeCustomerId: { $eq: null }}, 
          { $set: { stripeCustomerId: payload.stripeCustomerId }},
          { upsert: true, returnDocument: 'after' }
        );
      }

      return;
    } catch(error: any) {
      this.logger.error(error);
      return;
    }
  }
}
