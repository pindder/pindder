import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
import { AccountTypes, DesignTypes } from "@pindder/contracts";
import { ColorSnapshot } from "../../colors/schema/color.schema";

export type DesignDocument = HydratedDocument<Design>;

@Schema({ _id: false })
export class Specification {
    @Prop({ type: String, required: false })
    size!: string;

    @Prop({ type: String, required: false})
    description?: string;

    @Prop({ type: () => [ColorSnapshot] })
    colors?: ColorSnapshot[];

    @Prop({ type: Number, required: false })
    inStock?: number;

    @Prop({ type: Number, required: false })
    amount?: number;
}

@Schema({ timestamps: true })
export class Design {
    @Prop({ type: Object, default: null, allowNull: true })
    brand!: Record<string, any> | null;

    @Prop({ type: Object })
    tailor!: Record<string, any>;

    @Prop({ type: Object })
    client!: Record<string, any>;
    
    @Prop({ type: String, enum: AccountTypes, allowNull: false, default: AccountTypes.TAILOR })
    owner!: string;

    @Prop({ type: String, required: true })
    name!: string;

    @Prop({ type: [String] })
    categories!: string[];

    @Prop({ type: String, maxLength: 1000, default: null })
    description?: string | null;

    @Prop({ type: [String], required: true })
    images!: [string];

    @Prop({ type: String, required: true, enum: DesignTypes })
    type!: string;

    @Prop({ type: () => [Specification], required: true })
    specifications?: [Specification];

    @Prop({ type: () => [ColorSnapshot] })
    colors?: [ColorSnapshot];

    @Prop({ type: Number, default: null })
    estimatedProductionDays?: number | null; 

    @Prop({ type: Number, default: null })
    estimatedDeliveryDays?: number | null; 

    @Prop({ type: Number })
    unit?: number; 

    @Prop({ type: Number, allowNull: true })
    amount?: number | null;

    @Prop({ type: Number })
    vat?: number;

    @Prop({ type: [Object] })
    percentageDiscount?: Record<string, any>[];

    @Prop({ type: Boolean, default: false, required: true })
    catalogDisplay!: boolean;

    @Prop({ type: String })
    note?: string;

    @Prop({ type: Boolean, required: true, default: false })
    featured!: boolean;
}

export const DesignSchema = SchemaFactory.createForClass(Design);