import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SymptomQueryDocument = SymptomQuery & Document;

@Schema({ timestamps: true })
export class SymptomQuery {
  @Prop({ required: true })
  symptomText: string;

  @Prop([String])
  detectedSymptoms: string[];

  @Prop([String])
  suggestedCategories: string[];

  @Prop()
  userId?: string;

  @Prop({ default: 'text' })
  inputType: string; // 'text' | 'voice'

  @Prop({ default: 0 })
  confidenceScore: number;
}

export const SymptomQuerySchema = SchemaFactory.createForClass(SymptomQuery);
