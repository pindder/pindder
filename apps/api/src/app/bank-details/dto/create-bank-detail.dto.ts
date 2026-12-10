import { IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateBankDetailDto {
    @IsOptional()
    @IsString()
    bank!: string;
    bankName!: string;

    @IsNotEmpty()
    @IsString()
    accountNo!: string;

    @IsNotEmpty()
    @IsString()
    accountName!: string;
    sortCode!: string;
}
