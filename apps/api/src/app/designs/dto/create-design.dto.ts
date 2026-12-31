import { DesignTypes, IDiscount } from "@pindder/contracts";
import { IsArray, IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateDesignDto {
    @IsString()
    @IsNotEmpty()
    name!: string;
    
    @IsNotEmpty()
    @IsNumber()
    amount!: number;
    
    @IsString()
    description?: string;
    
    @IsEnum(DesignTypes)
    type!: string;

    @IsArray()
    specifications?: [any] 

    @IsArray()
    colors?: [any];

    @IsArray()
    images?: [string];

    @IsOptional()
    unit?: string;

    @IsOptional()
    percentageDiscount?: IDiscount[];

    @IsOptional()
    note?: string;

    @IsOptional()
    @IsMongoId()
    tailor?: string;

    @IsOptional()
    @IsMongoId()
    brand?: string;
}
