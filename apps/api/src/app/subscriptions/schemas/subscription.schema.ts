import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import mongoose, { Document, HydratedDocument, Types } from "mongoose";
import { Tailor } from "../../tailors/schemas/tailor.schema";
import { SubscriptionStatus } from "@pindder/contracts";
import { Brand } from "../../brands/schemas/brand.schema";

export type SubscriptionDocument = HydratedDocument<Subscription>;

@Schema({ 
    timestamps: true, 
    // toJSON: { virtuals: true },
    // toObject: { virtuals: true }
    virtuals: true
})
export class Subscription extends Document {
    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Brand })
    brand!: Types.ObjectId | null;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Tailor })
    tailor!: Types.ObjectId;

    @Prop({ type: Object, required: true })
    plan!: Record<string, any>;

    @Prop({ type: String, enum: SubscriptionStatus, default: SubscriptionStatus.none, required: true })
    status!: string;

    @Prop({ type: String, required: false })
    stripeSubId!: string | null;

    @Prop({ type: Date })
    expiresAt!: Date;

    @Prop({ type: Object })
    metadata?: Record<string, any>;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);