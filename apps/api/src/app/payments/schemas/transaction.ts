// apps/api/src/payments/schemas/transaction.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { Tailor } from '../../tailors/schemas/tailor.schema';
import { Client } from '../../clients/schemas/client.schema';
import { User } from '../../users/schemas/user.schema';
import { Order } from '../../orders/schemas/order.schema';
import { Plan } from '../../plans/schema/plan.schema';

export type TransactionDocument = HydratedDocument<Transaction>;

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: String })
  txRef?: string | null; 

  @Prop({ type: String })
  sessionId?: string | null;

  @Prop({ type: String })
  paymentIntent?: string | null;

  @Prop({ type: String })
  checkoutUrl?: string | null;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Tailor })
  tailor?: Types.ObjectId | null;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Client || User })
  client?: Types.ObjectId | null;

  @Prop({ type: String, required: true, default: 'ngn' })
  currency!: string;

  @Prop({ type: String })
  provider!: string;

  @Prop({ type: String })
  type!: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Order || Plan })
  service!: Types.ObjectId;

  @Prop({ type: String, required: true })
  amount!: string;

  @Prop({ type: String, required: true, default: 'pending' })
  status!: string; // 'pending', 'succeeded', 'failed', 'expired', complete

  @Prop({ type: Date })
  expiresAt?: Date | null;

  @Prop({ type: Object })
  metadata?: Record<string, any> | null; // Store custom context passed to Stripe
  
  @Prop({ type: Object }) 
  event?: Record<string, any> | null;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
TransactionSchema.index({ type: 1, status: 1, provider: 1 });