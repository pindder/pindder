import { DatePipe } from "@angular/common";
import { Component, EventEmitter, Input, Output, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, IonAvatar, IonThumbnail, IonContent, IonFooter, IonTextarea } from "@ionic/angular";
import { ChatMessage, IProfile, UserModel } from "@pindder/contracts";

@Component({
    selector: 'lib-chat-screen',
    imports: [IonTextarea, IonFooter, IonContent, IonAvatar, IonIcon, IonButton, IonButtons, IonToolbar, IonHeader, IonThumbnail, FormsModule, DatePipe],
    templateUrl: './lib-chat-screen.html',
    styleUrl: './lib-chat-screen.css'
})
export class ChatScreen {
    @ViewChild('content', { static: false }) content?: IonContent;
    
    @Input() conversationId!: string;
    @Input() conversation!: any;
    @Input() userModel!: UserModel;
    @Input() messages!: Array<ChatMessage>;
    @Input() profile!: IProfile;
    @Output() sendMsg = new EventEmitter<ChatMessage>();
    @Output() goBack = new EventEmitter();
    @Output() whileInput = new EventEmitter();

    draft = '';
    message!: ChatMessage;

    isRead(msg: ChatMessage): boolean {
        if (!this.counterpartLastReadAt) return false;
        return new Date(msg.createdAt) <= new Date(this.counterpartLastReadAt);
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
        if (!this.profile._id) return;

        const clientMessageId = crypto.randomUUID();
        
        this.message.id = clientMessageId;
        this.message.clientMessageId = clientMessageId;
        this.message.conversationId = this.conversationId;
        this.message.authorModel = this.userModel;
        this.message.authorId = this.profile._id;
        this.message.body = body;
        this.message.createdAt = new Date().toISOString();
        this.message.pending = true;

        this.draft = '';
        
        this.sendMsg.emit(this.message);
        this.scrollToBottom();
    }

    private scrollToBottom() {
        setTimeout(() => this.content?.scrollToBottom(200), 50);
    }
}