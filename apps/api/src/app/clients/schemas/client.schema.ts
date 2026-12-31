import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types, Document } from 'mongoose';
import { User } from '../../users/schemas/user.schema';
import { Tailor } from '../../tailors/schemas/tailor.schema';
// import { randomUUID } from 'crypto';

export type ClientDocument = HydratedDocument<Client>;

@Schema({ 
    timestamps: true, 
    toJSON: { virtuals: true },
    toObject: { virtuals: true } 
})
export class Client extends Document {
    @Prop({ type: String })
    fullname!: string;

    @Prop({ type: String, required: true })
    firstname?: string;

    @Prop({ type: String, required: true })
    lastname?: string;

    @Prop({ type: String })
    email!: string;

    @Prop({ type: String })
    username?: string;
    
    @Prop({ type: String })
    countryCode!: string;

    @Prop({ type: String })
    tel!: string;

    @Prop({ type: String })
    phoneNo!: string;

    @Prop({ type: mongoose.Schema.Types.ObjectId, ref: () => Tailor })
    referee!: Types.ObjectId;

    @Prop({ type: String, required: true })
    gender!: string;

    @Prop({ type: String, ref: () => User })
    user?: string;

    @Prop({ type: String })
    stripeCustomerId?: string;
}

export const ClientSchema = SchemaFactory.createForClass(Client);

// 1. Virtual definition for measurements belonging to this client
ClientSchema.virtual('measurements', {
    ref: 'measurement',
    localField: '_id',
    foreignField: 'tailor._id',
    justOne: true
});

// 2. Virtual definition for orders belonging to this client
ClientSchema.virtual('measurements', {
    ref: 'order',
    localField: '_id',
    foreignField: '_id',
    justOne: true
});