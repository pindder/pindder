import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { ParticipantModel } from './conversation.schema';

export type ChatDocument = HydratedDocument<Chat>;

@Schema({ timestamps: true })
export class Chat {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Conversation',
    required: true,
    index: true,
  })
  conversationId!: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['Tailor', 'User'] })
  authorModel!: ParticipantModel;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    required: true,
    refPath: 'authorModel',
  })
  authorId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  body!: string;

  @Prop({ type: Boolean, default: false })
  edited!: boolean;

  @Prop({ type: Boolean, default: false })
  deleted!: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ChatSchema = SchemaFactory.createForClass(Chat);
ChatSchema.index({ conversationId: 1, createdAt: -1, _id: -1 });