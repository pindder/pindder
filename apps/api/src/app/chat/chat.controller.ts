import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { AuthGuard } from '../auth/auth.guard';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { AuthUserDto } from '../auth/dto/authUser.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @UseGuards(AuthGuard)
  @Post('conversations')
  createConversation(
    @Req() req: { user: AuthUserDto },
    @Body() dto: CreateConversationDto,
  ) {
    return this.chatService.getOrCreateConversation(
      req.user,
      dto.recipientId,
      dto.orderId,
    );
  }

  @UseGuards(AuthGuard)
  @Get('conversations')
  listConversations(@Req() req: { user: AuthUserDto }) {
    return this.chatService.listConversations(req.user);
  }

  @UseGuards(AuthGuard)
  @Get('conversations/:id/messages')
  getMessages(
    @Req() req: { user: AuthUserDto },
    @Param('id') id: string,
    @Query('before') before?: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getMessages(
      id,
      req.user,
      before,
      limit ? Number(limit) : 30,
    );
  }
}
