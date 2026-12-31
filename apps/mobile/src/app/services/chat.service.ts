import { inject, Injectable, OnDestroy } from '@angular/core';
import { App } from '@capacitor/app';
import { ChatMessage, NewConversation, ReadReceiptEvent, TypingEvent } from '@pindder/contracts';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../environments/environment.production';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class ChatService implements OnDestroy {
  private socket: Socket | null = null;
  private http = inject(HttpClient);
  private readonly activeConversationId$ = new BehaviorSubject<string | null>(null);
  public readonly activeConversation = new Subject<any>();
  private readonly isForeground$ = new BehaviorSubject<boolean>(true);

  readonly messages$ = new Subject<ChatMessage>();
  readonly typing$ = new Subject<TypingEvent>();
  readonly readReceipts$ = new Subject<ReadReceiptEvent>();

  private typingSent = false;
  private typingStopTimer: ReturnType<typeof setTimeout> | null = null;
  private lastReadSentByConv = new Map<string, string>();

  constructor() {
    App.addListener('appStateChange', ({ isActive }) => {
      this.isForeground$.next(isActive);

      const activeId = this.activeConversationId$.value;
      if (isActive && activeId) {
        this.emitConversationRead(activeId);
      } else if (!isActive && activeId) {
        this.stopTypingNow(activeId);
      }
    });
  }

  connect(token: string): void {
    if (this.socket?.connected) return;

    this.socket = io(`${environment.wsUrl}/chat`, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
    });

    this.socket.on('connect', () => {
      const activeId = this.activeConversationId$.value;
      if (activeId) {
        this.socket?.emit('conversation:join', { conversationId: activeId });
        if (this.isForeground$.value) {
          this.emitConversationRead(activeId);
        }
      }
    });

    this.socket.on('message:new', (msg: ChatMessage) => {
      this.messages$.next(msg);

      // Auto-mark read only when this thread is actually open and foregrounded
      if (
        msg.conversationId === this.activeConversationId$.value &&
        this.isForeground$.value
      ) {
        this.emitConversationRead(msg.conversationId, msg.id);
      }
    });

    this.socket.on('typing:update', (evt: TypingEvent) => {
      this.typing$.next(evt);
    });

    this.socket.on('conversation:read', (evt: ReadReceiptEvent) => {
      this.readReceipts$.next(evt);
    });
  }

  listConversations(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/chat/conversations`);
  }

  getMessages(convo_id: string): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/chat/conversations/${convo_id}/messages`); 
  }

  createConversation(newConversation: NewConversation): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/chat/conversations`, newConversation);
  }

  async openConversation(conversationId: string, latestMessageId?: string): Promise<void> {
    const previousId = this.activeConversationId$.value;
    if (previousId && previousId !== conversationId) {
      this.stopTypingNow(previousId);
      this.socket?.emit('conversation:leave', { conversationId: previousId });
    }

    this.activeConversationId$.next(conversationId);
    this.socket?.emit('conversation:join', { conversationId });

    if (this.isForeground$.value) {
      this.emitConversationRead(conversationId, latestMessageId);
    }
  }

  async sendMessage(message: ChatMessage) {
    this.socket?.emit('message:send', message);
  }

  closeConversation(conversationId?: string): void {
    const targetId = conversationId ?? this.activeConversationId$.value;
    if (!targetId) return;

    this.stopTypingNow(targetId);
    this.socket?.emit('conversation:leave', { conversationId: targetId });

    if (this.activeConversationId$.value === targetId) {
      this.activeConversationId$.next(null);
    }
  }

  /** Call on `(ionInput)` from the message composer */
  onComposerInput(conversationId: string, draftText: string): void {
    if (!this.socket?.connected) return;

    const hasText = draftText.trim().length > 0;
    if (!hasText) {
      this.stopTypingNow(conversationId);
      return;
    }

    if (!this.typingSent) {
      this.typingSent = true;
      this.socket.emit('typing:update', { conversationId, isTyping: true });
    }

    if (this.typingStopTimer) {
      clearTimeout(this.typingStopTimer);
    }

    this.typingStopTimer = setTimeout(() => {
      this.stopTypingNow(conversationId);
    }, 1800);
  }

  /** Call right after emitting `message:send` */
  stopTypingNow(conversationId: string): void {
    if (this.typingStopTimer) {
      clearTimeout(this.typingStopTimer);
      this.typingStopTimer = null;
    }

    if (this.typingSent && this.socket?.connected) {
      this.typingSent = false;
      this.socket.emit('typing:update', { conversationId, isTyping: false });
    }
  }

  emitConversationRead(conversationId: string, lastReadMessageId?: string): void {
    if (!this.socket?.connected) return;

    if (lastReadMessageId && this.lastReadSentByConv.get(conversationId) === lastReadMessageId) {
      return;
    }

    if (lastReadMessageId) {
      this.lastReadSentByConv.set(conversationId, lastReadMessageId);
    }

    this.socket.emit('conversation:read', { conversationId, lastReadMessageId });
  }

  disconnect(): void {
    const activeId = this.activeConversationId$.value;
    if (activeId) {
      this.stopTypingNow(activeId);
    }
    this.socket?.disconnect();
    this.socket = null;
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
