import { UserModel } from "./chat.types";

export interface ChatMessage {
  id: string;
  conversationId: string;
  authorModel: UserModel;
  authorId: string;
  body: string;
  createdAt: string;
  clientMessageId?: string;
  pending?: boolean
}

export interface NewConversation {
  recipientId: string;
  orderId?: string;
}

export interface TypingEvent {
  conversationId: string;
  userId: string;
  acctType: UserModel;
  isTyping: boolean;
}

export interface ReadReceiptEvent {
  conversationId: string;
  readerId: string;
  readerModel: UserModel;
  lastReadAt: string;
  lastReadMessageId?: string;
}