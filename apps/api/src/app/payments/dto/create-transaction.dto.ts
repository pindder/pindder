import { IsMongoId, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateTransactionDto {
    @IsNotEmpty()
    amount!: string;
    
    @IsString()
    @IsNotEmpty()
    provider!: string;
    
    @IsString()
    @IsNotEmpty()
    type!: string;

    @IsNotEmpty()
    @IsMongoId()
    service!: string;
    
    @IsOptional()
    checkoutUrl?: string | null;

    @IsOptional()
    @IsMongoId()
    tailor?: string;

    @IsOptional()
    @IsMongoId()
    client?: string;
    
    @IsOptional()
    @IsString()
    txref?: string;

    @IsOptional()
    @IsString()
    sessionId?: string; 
    
    @IsOptional()
    @IsString()
    paymentIntent?: string;

    @IsOptional()
    expiresAt?: string;
}
