import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  Query,
  Sse,
  Header,
} from '@nestjs/common';
import { AccountService } from './account.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { AuthGuard } from '../auth/auth.guard';
import { CreateTailorDto } from '../tailors/dto/create-tailor.dto';

@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @Sse('stream/:user_id')
  @Header('Cache-Control', 'no-cache, no-transform')
  @Header('X-Accel-Buffering', 'no') // Disables buffering in Nginx / Render proxies
  @Header('Content-Type', 'text/event-stream')
  // @UseGuards(AuthGuard)
  streamAccountUpdates(@Param('user_id') userId: string) {
    return this.accountService.streamAccountUpdates(userId);
  }

  @Post()
  create(@Body() createAccountDto: CreateAccountDto) {
    return this.accountService.create(createAccountDto);
  }

  @Get()
  findAll() {
    return this.accountService.findAll();
  }

  @UseGuards(AuthGuard)
  @Get('profile')
  findOne(
    @Query('user_id') user_id?: string,
    @Query('acctType') acctType?: string,
    @Req() req?: any
  ) {
    return this.accountService.findOne(req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Patch(':id/update')
  update(@Param('id') id: string, @Body() data: CreateTailorDto) {
    return this.accountService.update(id, data);
  }

  @UseGuards(AuthGuard)
  @Delete()
  remove(@Req() req: any) {
    return this.accountService.remove(req.user);
  }
}
