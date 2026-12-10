import { IsOptional } from 'class-validator';

export class CreateClientDto {
    @IsOptional()
    fullname?: string;
    
    firstname!: string;
    lastname!: string;
    username!: string;
    
    @IsOptional()
    countryCode?: string;
    
    @IsOptional()
    tel?: string;

    @IsOptional()
    email?: string;

    @IsOptional()
    phoneNo?: string;

    referee!: string;    
    gender!: string;
    
    @IsOptional()
    measurements?: any[]
}
