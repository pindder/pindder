import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Conversation, ConversationDocument, ParticipantModel, ReadState } from './schema/conversation.schema';
import { Model, Types } from 'mongoose';
import { Socket } from 'socket.io';
import { Chat } from './entities/chat.entity';
import { ChatDocument } from './schema/chat.schema';
import { JwtService } from '@nestjs/jwt';
import { AuthUserDto } from '../auth/dto/authUser.dto';
import { InjectModel } from '@nestjs/mongoose';
import { MongoServerError } from 'mongodb';
import { IResponse } from '@pindder/contracts';

@Injectable()
export class ChatService {
  constructor(
    @InjectModel(Conversation.name) private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Chat.name) private readonly chatModel: Model<ChatDocument>,
    private readonly jwtService: JwtService,
  ) {}

  toParticipantModel(accountType: string ): ParticipantModel {
    return accountType === 'TAILOR' ? 'Tailor' : 'User';
  }

  /**
   * 
   * @param userA 
   * @param userB 
   * @param orderId 
   * @returns 
   * 
   * 
   */
  private buildThreadKey(
    userA: { id: Types.ObjectId; model: ParticipantModel },
    userB: { id: Types.ObjectId; model: ParticipantModel },
    orderId?: Types.ObjectId,
  ): string {
    const pair = [userA, userB]
      .map((p) => `${p.model}:${p.id.toHexString()}`)
      .sort()
      .join('__');

    return orderId ? `order:${orderId.toHexString()}__${pair}` : `dm__${pair}`;
  }

  /**
   * 
   * @param id 
   * @param label 
   * @returns 
   * 
   * Ensures user id is valid mongoDB objectId
   */
  private assertObjectId(id: string, label: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid ${label}`);
    }
    return new Types.ObjectId(id);
  }

  /**
   * 
   * @param conversationId 
   * @param user 
   * @returns
   * 
   * Ensures that a user is part of the conversation
   */
  async assertMember(
    conversationId: string,
    user: AuthUserDto,
  ): Promise<ConversationDocument> {
    const convOid = this.assertObjectId(conversationId, 'conversationId');
    const userOid = this.assertObjectId(user.sub, 'userId');
    const model = this.toParticipantModel(user.acctType);

    const conversation = await this.conversationModel.findById(convOid).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const isMember = conversation.participants.some(
      (p) => p.id.equals(userOid) && p.model === model,
    );
    if (!isMember) {
      throw new ForbiddenException('Not a participant in this conversation');
    }

    return conversation;
  }

  async verifyHandshakeToken(
    client: Socket,
  ): Promise<AuthUserDto> {
    const authToken =
      typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token.trim()
        : '';

    const header = client.handshake.headers?.authorization;
    const headerToken =
      typeof header === 'string' && /^bearer\s+/i.test(header)
        ? header.replace(/^bearer\s+/i, '').trim()
        : '';

    const rawToken = authToken || headerToken;

    if (!rawToken) {
      throw new UnauthorizedException('Missing chat token');
    }

    const cleanToken = rawToken.replace(/^bearer\s+/i, '').trim();
    const payload = await this.jwtService.verifyAsync<AuthUserDto>(cleanToken);

    if (!payload.sub || !payload.acctType) {
      throw new UnauthorizedException('Invalid chat token payload');
    }

    return payload as AuthUserDto;
  }

  async getOrCreateConversation(
    user: AuthUserDto,
    recipientId: string,
    orderId?: string,
  ): Promise<IResponse<ConversationDocument>> {
    const senderOid = this.assertObjectId(user.sub, 'userId');
    const recipientOid = this.assertObjectId(recipientId, 'recipientId');
    const senderModel = this.toParticipantModel(user.acctType);
    const recipientModel: ParticipantModel =
      senderModel === 'Tailor' ? 'User' : 'Tailor';

    const orderOid = orderId ? this.assertObjectId(orderId, 'orderId') : undefined;
    const sender = { id: senderOid, model: senderModel };
    const recipient = { id: recipientOid, model: recipientModel };
    const threadKey = this.buildThreadKey(sender, recipient, orderOid);

    try {
      const conversation = await this.conversationModel
        .findOneAndUpdate(
          { threadKey },
          {
            $setOnInsert: {
              participants: [sender, recipient],
              threadKey,
              ...(orderOid ? { orderId: orderOid } : {}),
            },
          },
          { upsert: true, new: true },
        )
        .exec();

      const res: IResponse<ConversationDocument> = {
        statusCode: 200,
        msg: '',
        data: conversation
      };
      return res;
    } catch (err) {
      // Handles rare E11000 races on concurrent upserts
      if (err instanceof MongoServerError && err.code === 11000) {
        const existing = await this.conversationModel.findOne({ threadKey }).exec();
        if (existing) {
          const res: IResponse<ConversationDocument> = {
            statusCode: 200,
            msg: '',
            data: existing
          };

          return res;
        }
        throw new ConflictException('Conversation already exists');
      }
      throw err;
    }
  }

  async createMessage(
    conversationId: string,
    user: AuthUserDto,
    body: string,
  ): Promise<{
    message: ChatDocument;
    participants: Conversation['participants'];
  }> {
    const conversation = await this.assertMember(conversationId, user);
    const authorId = this.assertObjectId(user.sub, 'userId');
    const authorModel = this.toParticipantModel(user.acctType);

    const message = await this.chatModel.create({
      conversationId: conversation._id,
      authorModel,
      authorId,
      body: body.trim(),
    });

    // Optional: keep inbox sorting / preview fresh
    await this.conversationModel
      .updateOne(
        { _id: conversation._id },
        { $set: { lastMessageAt: message.createdAt ?? new Date() } },
      )
      .exec();

    return {
      message,
      participants: conversation.participants,
    };
  }

  async getMessages(
    conversationId: string,
    user: AuthUserDto,
    before?: string,
    limit = 30,
  ): Promise<{ items: ChatDocument[]; nextCursor: string | null }> {
    const conversation = await this.assertMember(conversationId, user);
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const filter: Record<string, unknown> = {
      conversationId: conversation._id,
    };

    if (before) {
      const beforeDate = new Date(before);
      if (Number.isNaN(beforeDate.getTime())) {
        throw new BadRequestException('Invalid before cursor');
      }
      filter.createdAt = { $lt: beforeDate };
    }

    const docs = await this.chatModel
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(safeLimit + 1)
      .exec();

    const hasMore = docs.length > safeLimit;
    const items = hasMore ? docs.slice(0, safeLimit) : docs;
    const oldest = items[items.length - 1];
    const nextCursor =
      hasMore && oldest?.createdAt
        ? new Date(oldest.createdAt).toISOString()
        : null;

    return { items: items.reverse(), nextCursor };
  }

  async listConversations(user: AuthUserDto): Promise<ConversationDocument[]> {
    const userOid = this.assertObjectId(user.sub, 'userId');
    const model = this.toParticipantModel(user.acctType);

    const conversations = await this.conversationModel
      .find({
        participants: { $elemMatch: { id: userOid, model } },
      })
      .populate({
        path: 'participants.id',
        select: 'fullname email username profileImg countryCode tel accountType',
      })
      .populate('orderId')
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean()
      .exec();

    // return conversations.map((conv) => this.toInboxDto(conv, userOid, model));
    return conversations;
  }

  async markConversationRead(
    conversationId: string,
    user: AuthUserDto,
    lastReadMessageId?: string,
  ): Promise<{ conversationId: string; readAt: string; lastReadMessageId?: string }> {
    const conversation = await this.assertMember(conversationId, user);
    const userOid = this.assertObjectId(user.sub, 'userId');
    const model = this.toParticipantModel(user.acctType);
    const now = new Date();

    const messageOid = lastReadMessageId
      ? this.assertObjectId(lastReadMessageId, 'lastReadMessageId')
      : undefined;

    // Try updating existing participant readState first
    const updated = await this.conversationModel
      .updateOne(
        {
          _id: conversation._id,
          readStates: { $elemMatch: { id: userOid, model } },
        },
        {
          $set: {
            'readStates.$.lastReadAt': now,
            ...(messageOid ? { 'readStates.$.lastReadMessageId': messageOid } : {}),
          },
        },
      )
      .exec();

    if (updated.matchedCount === 0) {
      await this.conversationModel
        .updateOne(
          { _id: conversation._id },
          {
            $push: {
              readStates: {
                id: userOid,
                model,
                lastReadAt: now,
                ...(messageOid ? { lastReadMessageId: messageOid } : {}),
              },
            },
          },
        )
        .exec();
    }

    return {
      conversationId: String(conversation._id),
      readAt: now.toISOString(),
      ...(messageOid ? { lastReadMessageId: messageOid.toHexString() } : {}),
    };
  }

  async computeUnreadCount(
    conversation: { _id: Types.ObjectId; readStates?: ReadState[] },
    userOid: Types.ObjectId,
    model: ParticipantModel,
  ): Promise<number> {
    const state = conversation.readStates?.find(
      (r) => r.id.equals(userOid) && r.model === model,
    );

    const filter: Record<string, unknown> = {
      conversationId: conversation._id,
      deleted: { $ne: true },
      // Don't count messages authored by the current user
      $nor: [{ authorId: userOid, authorModel: model }],
    };

    if (state?.lastReadAt) {
      filter.createdAt = { $gt: state.lastReadAt };
    }

    return this.chatModel.countDocuments(filter).exec();
  }
}
