import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { IonList, IonItem, IonAvatar, IonLabel, IonText, IonNote, IonThumbnail } from "@ionic/angular";
import { EmptyState } from "../empty-state/empty-state";
import { DataTypes } from "@pindder/contracts";
import { DatePipe } from "@angular/common";

@Component({
    selector: 'lib-chat-list',
    imports: [IonNote, IonText, IonLabel, IonAvatar, IonItem, IonList, IonThumbnail, EmptyState, DatePipe ],
    templateUrl: './lib-chat-list.html',
    styleUrl: './lib-chat-list.css'
})
export class ChatList implements OnInit{
    @Input() chats!:any[];
    @Input() userModel!: string;
    @Input() isLoading = false;
    
    @Output() openChat = new EventEmitter<any>();

    dataTypes = DataTypes;

    ngOnInit(): void {
        return;
    }
}