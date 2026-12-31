import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ChatService } from '../../services/chat.service';
import { HttpErrorResponse } from '@angular/common/http';
import { IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonRefresherContent, IonRefresher, RefresherCustomEvent, IonSpinner, IonSearchbar, IonList, IonItem, IonLabel, IonText, IonAvatar, IonThumbnail, IonNote } from '@ionic/angular';
import { Subject } from 'rxjs';
import { EmptyState } from '@pindder/shared-ui';
import { DataTypes, type UserModel } from '@pindder/contracts';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-conversations',
  imports: [
    IonText, IonList, IonSearchbar, IonSpinner, IonRefresher,
    IonRefresherContent, IonContent, IonHeader, IonToolbar,
    IonButtons, IonBackButton, IonTitle, IonItem, EmptyState,
    IonLabel, DatePipe,
    IonAvatar,
    IonThumbnail,
    IonNote
],
  templateUrl: './conversations.html',
  styleUrl: './conversations.css',
})
export class Conversations implements OnInit{
  private chatService = inject(ChatService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  chats: any[] = [];
  isLoading = true;
  private searchSubject = new Subject<string>();

  dataTypes = DataTypes;
  userModel: UserModel = 'Tailor'

  ngOnInit(): void {
    this.fetchConversations();
  }

  onSearchInput(event: any) {
    const value = event.target.value || '';
    this.searchSubject.next(value);
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchConversations(event);
  }

  fetchConversations(refresher?: RefresherCustomEvent) {
    this.chatService.listConversations().subscribe({
      next: (response: any) => {
        this.chats = response;
        console.log(this.chats);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      complete: () => {
        if(refresher) {
          refresher.target.complete()
        }
      }
    })
  }

  openConversation(convo: any) {
    this.chatService.activeConversation.next(convo);
    this.router.navigate(['chat/', convo._id]);
  }

  startNewConversation() {
    return;
  }
}
