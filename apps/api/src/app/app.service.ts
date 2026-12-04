import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { SharedService } from './shared/shared.service';
import { InjectModel } from '@nestjs/mongoose';
import { Country } from './shared/schemas/country.schema';
import { Model } from 'mongoose';
import { RedisService } from './shared/redis.service';

@Injectable()
export class AppService {
  private logger = new Logger(AppService.name);

  constructor(
    private readonly sharedService: SharedService,
    private readonly redisService: RedisService,
    @InjectModel(Country.name) private readonly countryModel: Model<Country>
  ) {}

  getHello(): string {
    return 'Hello World!';
  }

  async fetchCountriesList() {
    try {
      // when redis is initialized
      if(this.redisService.isInitialized()){
        const countries = this.redisService.getCachedResponse('countries');

        if(!countries) {
          const res = await this.countryModel.find().lean();
          
          if(!res) {
            const res = await this.sharedService.retrieveCountries();
            console.log(res);
            return res;
          }
        }
      } else {
        const countries = await this.countryModel.find().lean();

        if(!countries) {
          const response = await this.sharedService.retrieveCountries();
          
          return response.data.data;     
        }
        
        return countries;
      } 
    } catch(error: any) {
      this.logger.error(error);
      throw new InternalServerErrorException(error);
    }
  }
}
