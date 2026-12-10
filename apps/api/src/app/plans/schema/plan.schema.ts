import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document, HydratedDocument, Model } from "mongoose";

export type PlanDocument = HydratedDocument<Plan>;

@Schema({ 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})
export class Plan extends Document {
    @Prop({ type: String, required: true })
    name!: string;

    @Prop({ type: String, required: true })
    interval!: string;

    @Prop({ type: Number, required: true, default: 1 })
    intervalCount!: number;

    @Prop({ type: [String], required: true })
    features!: string[];

    @Prop({ type: Number, required: true })
    amount!: number;

    @Prop({ type: String })
    description?: string;

    @Prop({ type: Object, default: null })
    metadata?: Record<string, any> | null;

    @Prop({ type: Boolean, default: false })
    free!: boolean

    @Prop({ type: Boolean, default: false })
    recommended!: boolean;

    @Prop({ type: Boolean, default: true })
    active!: boolean;
}

export const PlanSchema = SchemaFactory.createForClass(Plan);

PlanSchema.statics.getPlansWithStatistics = async function (options?: {
    limit?: number,
    skip?: number,
    search?: string
}) {
    const { limit = 20, skip = 0, search } = options || {};

    const pipeline: any[] = [];

    if (search) {
        pipeline.push({
            $match: {
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                ]
            }
        });
    }

    pipeline.push(
        {
            $lookup: {
                from: 'subscriptions', // MongoDB collection name for subscriptions
                localField: '_id',
                foreignField: 'plan._id', // Field in Subscription document
                as: 'subscribers'
            }
        },
        {
            $addFields: {
                totalSubscribers: { $size: '$subscribers' },
            }
        },
        { $skip: skip },
        { $limit: limit }
    );

    return await this.aggregate(pipeline);
}

// Custom Model Interface for NestJS Dependency Injection
export interface IPlanModel extends Model<PlanDocument> {
  getPlansWithStatistics(options?: { limit?: number; skip?: number; search?: string }): Promise<any[]>;
}