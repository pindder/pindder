import { Global, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Token } from '../tokens/schemas/token.schema';
import { TokenStatus, TokenTypes } from '@pindder/contracts';
import { generateCode } from './helpers';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';
// import { Cron, CronExpression } from '@nestjs/schedule';
import { Country } from './schemas/country.schema';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

@Global()
@Injectable()
export class SharedService {
    private logger = new Logger(SharedService.name);
    private readonly SALT_ROUNDS = 15;

    private countries_url!: string;
    private countries_api_key!: string;

    constructor(
        private readonly http: HttpService,
        private configService: ConfigService,
        private redisService: RedisService,
        @InjectModel(Country.name) private readonly countryModel: Model<Country>,
        @InjectModel(Token.name) private readonly tokenModel: Model<Token>
    ) {
        this.countries_url = this.configService.getOrThrow<string>('COUNTRIES_URL');
        this.countries_api_key = this.configService.getOrThrow<string>('COUNTRIES_API_KEY');

        if(!this.countries_url || !this.countries_api_key) {
            this.logger.warn(
                `Missing countries api_url or countries_api_key please check that they are provided in your env::`
            );
        }
    }

    generateId(): string {
        return uuidv4();
    }

    async findToken(tokenString?: string) {
        try {
            const token = await this.tokenModel.findOne({ 
                $or: [
                    { token: tokenString }
                ]
            });

            if(!token) {
                throw new NotFoundException();
            }

            return token;
        } catch(error: any) {
            throw new InternalServerErrorException(`${error}`);
        }
    }

    async hasValidToken(acct: any) {
        try {
            const acct_token = await this.tokenModel.findOne({ account: acct }).exec();
            
            if(!acct_token) {
                return { hasToken: false };
            } else {
                if(acct_token && acct_token.status === TokenStatus.ACTIVE) {
                    return { hasToken: true, existing_token: acct_token, status: TokenStatus.ACTIVE };
                }
                return { hasToken: true, existing_token: acct_token, status: TokenStatus.INVALIDATED };
            }
        } catch(error: any){
            throw new InternalServerErrorException(`${error}`);
        }
    }

    async createToken(acctType: string, acct: any, tokenType = '', tkn = '') {
        try {
            const token = new this.tokenModel();

            token.type = tokenType ?? TokenTypes.CODE;
            if(tkn) {
                token.token = tkn
            } else {
                token.token = generateCode();
            }
            token.status = TokenStatus.ACTIVE;
            token.accountType = acctType;

            token.account = acct;

            await token.save(); 

            return token;
        } catch(error: any) {
            throw new InternalServerErrorException(`${error}`);
        }
    }

    async updateToken(acctType: string, acct: any, tokenType: string, newToken?: string) {
        try {
            const token = await this.tokenModel.findOneAndUpdate({ account: acct }, {
                type: tokenType,
                accountType: acctType,
                account: acct,
                token: newToken ?? generateCode(),
                status: TokenStatus.ACTIVE
            }, { upsert: true, returnDocument: "after" });

            return token;
        } catch(error) {
            throw new InternalServerErrorException(`${error}`);
        }
    }

    /**
   * Hashes a plain-text password using bcrypt with standard salt rounds.
   * 
   * @param plainTextPassword The raw password from user input (e.g., registration request)
   * @returns Promise<string> The generated bcrypt password hash to be saved in DB
   */
    async hashPassword(plainTextPassword: string): Promise<string> {
        const salt = await bcrypt.genSalt(this.SALT_ROUNDS);
        return bcrypt.hash(plainTextPassword, salt);
    }

    /**
   * Compares a candidate plain-text password against a stored bcrypt hash.
   * 
   * @param plainTextPassword The login input password to check
   * @param hashedPassword The stored hash retrieved from the database
   * @returns Promise<boolean> True if match succeeds, false otherwise
   */
    async comparePassword(
        plainTextPassword: string,
        hashedPassword: string,
    ): Promise<boolean> {
        return bcrypt.compare(plainTextPassword, hashedPassword);
    }

    async retrieveCountries() {
        try{
            const response = await firstValueFrom(this.http.get(
                `${this.countries_url}/countries`, 
                { headers: { 
                    'X-CSCAPI-KEY': `${this.countries_api_key}`
                }}
            ));

            if(this.redisService.isInitialized()) {
                await this.redisService.setCachedResponse('countries', response.data);
            }

            await this.countryModel.insertMany(response.data);
            return response.data;
        } catch(error: unknown) {
            this.logger.error(error);
            return error;
        }
    }

    async invalidateToken(acct: string) {
        try {
            const token = await this.tokenModel.findOneAndDelete({ account: acct });

            return token;
        } catch(error: any) {
            this.logger.error(error);
            return error;
        }
    }

    /** Scheduled jobs */
    // @Cron(CronExpression.EVERY_DAY_AT_1AM, {
    //     name: 'refresh-countries-list',
    //     timeZone: 'Africa/Lagos',
    // })
    // async handleRefreshCountriesList() {
    //     try{
    //         const response: any = await this.retrieveCountries();

    //         if(!this.redisService.isInitialized) {
    //             await this.countryModel.updateMany(response.data.data);

    //             return response.data.data;
    //         }

    //         this.redisService.setCachedResponse('countries', response.data.data);

    //         return;
    //     } catch(error: unknown) {
    //         this.logger.error(error);
    //         return;
    //     }
    // }

}
