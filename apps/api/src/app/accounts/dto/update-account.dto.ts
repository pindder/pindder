import { PartialType } from '@nestjs/swagger';
// import { CreateAccountDto } from './create-account.dto';
import { CreateTailorDto } from '../../tailors/dto/create-tailor.dto';

export class UpdateAccountDto extends PartialType(CreateTailorDto) {}
