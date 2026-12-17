import { Schema, Prop, SchemaFactory } from "@nestjs/mongoose";
import mongoose, { HydratedDocument, Types } from "mongoose";
import { Tailor } from "../../tailors/schemas/tailor.schema";
import { User } from "../../users/schemas/user.schema";
import { Order } from "./order.schema";
import { Design } from "../../designs/schemas/design.schema";

export type QuoteDocument = HydratedDocument<Quote>;

@Schema({ _id: false })
export class Quote {
    @Prop({ type: String, allowNull: true })
    note?: string | null;

    @Prop({ type: Number })
    amount!: number;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Tailor })
    tailor!: Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => User })
    customer!: Types.ObjectId;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Order })
    order?: Types.ObjectId | null;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Design })
    design!: Types.ObjectId;

    @Prop({ type: Number, allowNull: true })
    estimatedProductionDays?: number | null; 

    @Prop({ type: Number, allowNull: true })
    estimatedDeliveryDays?: number | null; 

    @Prop({ type: mongoose.Schema.Types.Date, required: true })
    dueDate!: Date;

    @Prop({ type: Number, required: true, default: 0 })
    satisfiedParties!: number;
}

export const QuoteSchema = SchemaFactory.createForClass(Quote);