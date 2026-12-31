import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import mongoose, { HydratedDocument, Types } from "mongoose";

export type ConversationDocument = HydratedDocument<Conversation>;
export type ParticipantModel = 'User' | 'Tailor';

@Schema({ _id: false })
export class Participant {
  @Prop({ type: String, required: true, enum: ['User', 'Tailor'] })
  model!: ParticipantModel;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'participants.model',
  })
  id!: Types.ObjectId;
}

@Schema({ _id: false })
export class ReadState {
  @Prop({ type: String, required: true, enum: ['User', 'Tailor'] })
  model!: ParticipantModel;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'readStates.model',
  })
  id!: Types.ObjectId;

  @Prop({ type: Date, required: true })
  lastReadAt!: Date;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Chat' })
  lastReadMessageId?: Types.ObjectId;
}

@Schema({ timestamps: true })
export class Conversation {
    @Prop({ type: [Participant], required: true })
    participants!: Participant[];

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true })
    orderId?: Types.ObjectId;

    // e.g. "dm:userId:tailorId" or "order:orderId:userId:tailorId"
    @Prop({ type: String, required: true })
    threadKey!: string;

    @Prop({ type: String })
    lastMessage!: string;

    @Prop({ type: Date, index: true })
    lastMessageAt?: Date;

    @Prop({ type: [ReadState], default: [] })
    readStates!: ReadState[];
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ threadKey: 1 }, { unique: true });