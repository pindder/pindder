import { IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SendMessageDto {
  @IsMongoId()
  conversationId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  body!: string;

  // Optional: helps Ionic reconcile optimistic UI messages on reconnect/ack
  @IsOptional()
  @IsString()
  @MaxLength(100)
  clientMessageId?: string;
}