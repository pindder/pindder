import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
  Query,
  Req,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { AuthGuard } from '../auth/auth.guard';
import { UpdateQuoteDto } from './dto/update-quote.dto';
import { AuthUserDto } from '../auth/dto/authUser.dto';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @UseGuards(AuthGuard)
  @Post()
  create(@Body() createOrderDto: CreateOrderDto, @Req() req: { user: AuthUserDto }) {
    return this.orderService.create(createOrderDto, req.user);
  }

  @Post('user')
  createUser(@Body() body: {order: CreateOrderDto, user: AuthUserDto }) {
    return this.orderService.create(body.order, body.user);
  }

  @UseGuards(AuthGuard)
  @Get(':id/quotes')
  findOrderQuotes(@Param('id') order_id: string) {
    return this.orderService.findOrderQuotes(order_id);
  }

  @UseGuards(AuthGuard)
  @Get()
  findAll(
    @Req() req: { user: AuthUserDto },
    @Query('status') status?: string, 
    @Query('client') client?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.orderService.findAll(req.user, status, client, page, limit);
  }

  @UseGuards(AuthGuard)
  @Get('search')
  search(@Query('q') query: string, @Req() req: any) {
    return this.orderService.search(query, req.user);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.orderService.findOne(id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateOrderDto: UpdateOrderDto) {
    return this.orderService.update(id, updateOrderDto);
  }

  @UseGuards(AuthGuard)
  @Patch(':id/quotes')
  updateOrderQuotes(@Param('id') quote_id: string, @Body() updateQuoteDto: UpdateQuoteDto) {
    return this.orderService.updateQuote(quote_id, updateQuoteDto);
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.orderService.cancelOrder(id);
  }
}
