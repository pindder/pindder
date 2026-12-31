import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { AuthUserDto } from '../auth/dto/authUser.dto';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { Logger } from '@nestjs/common';

@WebSocketGateway({ namespace: '/chat' })
export class ChatGateway implements OnGatewayInit, OnGatewayConnection{
  private logger = new Logger(ChatGateway.name);
  @WebSocketServer() server!: Server;

  constructor(
    private readonly chatService: ChatService
  ) {}

  afterInit(server: Server) {
    server.use(async (socket, next) => {
      let payload: AuthUserDto;
      try {
        payload = await this.chatService.verifyHandshakeToken(socket);
      } catch (err) {
        this.logger.warn(`WS handshake rejected (${socket.id}): ${(err as Error)?.message ?? 'Unauthorized'}`);
        return next(new Error('Unauthorized'));
      }

      socket.data.user = payload;
      return next();
    });
  }

  async handleConnection(client: Socket) {
    const user = client.data.user as AuthUserDto;
    const convo = `${this.chatService.toParticipantModel(user.acctType)}:${user.sub}`;
    await client.join(convo);
    
    this.logger.log(`${user.username} joined ${convo} chat`);
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: { conversationId: string },
  ) {
    const user = client.data.user as AuthUserDto;
    const conversation = await this.chatService.assertMember(dto.conversationId, user);
    const convId = conversation._id.toString();

    // Optional: leave any previously opened thread on this socket
    if (client.data.activeConversationId && client.data.activeConversationId !== convId) {
      await client.leave(`conv:${client.data.activeConversationId}`);
    }

    client.data.activeConversationId = convId;
    await client.join(`conv:${convId}`);

    return { ok: true, conversationId: convId };
  }

  @SubscribeMessage('conversation:leave')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto?: { conversationId?: string },
  ) {
    const activeId = dto?.conversationId ?? (client.data.activeConversationId as string | undefined);
    if (activeId) {
      await client.leave(`conv:${activeId}`);
      if (client.data.activeConversationId === activeId) {
        client.data.activeConversationId = undefined;
      }
    }
    return { ok: true };
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: SendMessageDto,
  ) {
    const user = client.data.user as AuthUserDto;
    const { message, participants } = await this.chatService.createMessage(
      dto.conversationId,
      user,
      dto.body,
    );

    const payload = {
      ...message.toObject(),
      id: message._id.toString(),
      clientMessageId: dto.clientMessageId,
    };

    for (const p of participants) {
      this.server.to(`${p.model}:${p.id.toHexString()}`).emit('message:new', payload);
    }

    return { ok: true, message };
  }

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    const user = client.data.user as AuthUserDto;
    await this.chatService.assertMember(payload.conversationId, user);

    client.to(`conv:${payload.conversationId}`).emit('typing:update', {
      conversationId: payload.conversationId,
      userId: user.sub,
      role: user.acctType,
      isTyping: true,
    });
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    const user = client.data.user as AuthUserDto;
    await this.chatService.assertMember(payload.conversationId, user);

    client.to(`conv:${payload.conversationId}`).emit('typing:update', {
      conversationId: payload.conversationId,
      userId: user.sub,
      role: user.acctType,
      isTyping: false,
    });
  }

  @SubscribeMessage('conversation:read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string; lastReadMessageId?: string },
  ) {
    const user = client.data.user as AuthUserDto;
    const receipt = await this.chatService.markConversationRead(
      payload.conversationId,
      user,
      payload.lastReadMessageId,
    );

    // Notify counterpart (including their personal inbox room for badge clearing)
    this.server.to(`conv:${payload.conversationId}`).emit('conversation:read', {
      ...receipt,
      readerId: user.sub,
      readerRole: user.acctType,
    });
    client.emit('inbox:unread_updated', {
      conversationId: payload.conversationId,
      unreadCount: 0,
    });

    return { ok: true, ...receipt };
  }

  // async handleDisconnect(client: Socket) {
  //   const user = client.data.user as AuthUserDto | undefined;
  //   const key = client.data.participantKey as string | undefined;
  //   if (!user || !key) return;

  //   this.clearTypingTimersForSocket(client.id);

  //   const nextCount = Math.max(0, (this.socketCounts.get(key) ?? 1) - 1);
  //   this.socketCounts.set(key, nextCount);

  //   if (nextCount === 0) {
  //     const timer = setTimeout(async () => {
  //       this.offlineTimers.delete(key);
  //       if ((this.socketCounts.get(key) ?? 0) === 0) {
  //         await this.broadcastPresence(user, 'offline', new Date().toISOString());
  //       }
  //     }, 4000);
  //     this.offlineTimers.set(key, timer);
  //   }
  // }
}
