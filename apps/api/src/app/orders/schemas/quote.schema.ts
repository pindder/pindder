import { Schema, Prop, SchemaFactory } from "@nestjs/mongoose";
import mongoose, { HydratedDocument, Types } from "mongoose";
import { Tailor } from "../../tailors/schemas/tailor.schema";
import { Order } from "./order.schema";
import { Design } from "../../designs/schemas/design.schema";
import { QuoteStatus } from "@pindder/contracts";

export type QuoteDocument = HydratedDocument<Quote>;
export type ClientRefModel = 'Client' | 'User';

@Schema({ timestamps: true })
export class Quote {
    @Prop({ type: String, allowNull: true })
    note?: string | null;

    @Prop({ type: Number })
    amount!: number;

    @Prop({
        type: String,
        required: true,
        enum: ['Client', 'User'],
        default: 'Client'
    })
    clientModel!: ClientRefModel;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Tailor })
    tailor!: Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, refPath: 'clientModel' })
    client!: Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Order })
    order?: Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Design })
    design!: Types.ObjectId;

    @Prop({ type: Number, required: true, default: 0 })
    satisfiedParties!: number;
    
    @Prop({ type: String, required: true })
    initiator!: string;

    @Prop({ type: Number, allowNull: true })
    estimatedProductionDays?: number; 

    @Prop({ type: Number, allowNull: true })
    estimatedDeliveryDays?: number; 

    @Prop({ type: mongoose.Schema.Types.Date })
    dueDate?: Date;

    @Prop({ type: String, enum: QuoteStatus, allowNull: true })
    status?: string | null;
}

export const QuoteSchema = SchemaFactory.createForClass(Quote);