import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ChatMessage, UserModel } from '@pindder/contracts';
import { ChatService } from '../../services/chat.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-chat',
  imports: [],
  templateUrl: './chat.html',
  styleUrl: './chat.css',
})
export class Chat implements OnInit{
  private router = inject(Router);
  private chatService = inject(ChatService);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);

  conversationId = '';
  currentUserId = '';
  counterpartName = 'Tailor';
  counterpartAvatar = '';
  counterpartOnline = false;
  lastSeenLabel = '';
  counterpartLastReadAt: string | null = null;
  isCounterpartTyping = false;
  conversation: any;

  draft = '';
  messages: Array<ChatMessage & { pending?: boolean }> = [];
  userModel: UserModel = 'Tailor'

  ngOnInit(): void {
    this.getMessages();
    this.chatService.activeConversation
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((val) => {
      this.conversation = val;
      console.log(val);
      this.cdr.markForCheck();
    });
  }

  getMessages() {
    this.chatService.getMessages(this.conversationId).subscribe({
      next: (response: any) => {
        console.log(response);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  isRead(msg: ChatMessage): boolean {
    if (!this.counterpartLastReadAt) return false;
    return new Date(msg.createdAt) <= new Date(this.counterpartLastReadAt);
  }

  onInput() {
    this.chatService.onComposerInput(this.conversationId, this.draft);
  }

  onEnterKey(event: Event) {
    const kb = event as KeyboardEvent;
    if (!kb.shiftKey) {
      kb.preventDefault();
      this.send();
    }
  }

  send() {
    const body = this.draft.trim();
    if (!body) return;

    const clientMessageId = crypto.randomUUID();
    const messageObj = {
      id: clientMessageId,
      clientMessageId: clientMessageId,
      conversationId: this.conversationId,
      authorModel: this.userModel,
      authorId: this.currentUserId,
      body: body,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    this.messages.push(messageObj);

    this.draft = '';
    this.chatService.stopTypingNow(this.conversationId);
    this.chatService.sendMessage(messageObj);
    // emit message:send via your ChatSocketService with { conversationId, body, clientMessageId }
  }

  goBack() {
    this.router.navigate(['app/conversations'])
  }
}
