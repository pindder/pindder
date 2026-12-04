import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Document } from "mongoose";

@Schema({
    timestamps: true,
    virtuals: true,    
})
export class Country extends Document{
    @Prop({ type: Number })
    id!: number;
    
    @Prop({ type: String })
    name!: string;
    
    @Prop({ type: String })
    iso2!: string;

    @Prop({ type: String })
    iso3!: string;
    
    @Prop({ type: String })
    phonecode!: string;
    
    @Prop({ type: String })
    capital!: string;
    
    @Prop({ type: String })
    currency!: string;
    
    @Prop({ type: String })
    native!: string;
    
    @Prop({ type: String })
    emoji!: string;
    
    @Prop({ type: String })
    latitude!: string;
    
    @Prop({ type: String })
    longitude!: string;
    
    @Prop({ type: String })
    region!: string;
    
    @Prop({ type: Number })
    region_id!: number;
    
    @Prop({ type: String })
    subregion!: string;
    
    @Prop({ type: Number })
    subregion_id!: number;
    
    @Prop({ })
    timezones!: string;
}

export const CountrySchema = SchemaFactory.createForClass(Country);