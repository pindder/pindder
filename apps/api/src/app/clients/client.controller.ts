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
} from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('clients')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @UseGuards(AuthGuard)
  @Post()
  async create(
    @Req() req: any, 
    @Body() createClientDto: CreateClientDto
  ) {
    return await this.clientService.create(createClientDto, req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Get('search')
  search(@Query('q') query: string, @Req() req: any) {
    return this.clientService.search(query, req.user.sub);
  }

  @UseGuards(AuthGuard)
  @Get()
  async findAll(
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('tailor_id') tailor_id: string, 
    @Query('last_id') last_id: string,
    @Req() req: any
  ) {
    if(tailor_id) {
      return await this.clientService.findAll(tailor_id, page, limit, last_id);
    } else {
      return await this.clientService.findAll(req.user.sub, page, limit, last_id);
    }
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clientService.findOne(id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateClientDto: UpdateClientDto) {
    return this.clientService.update(id, updateClientDto);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.clientService.remove(id);
  }
}
