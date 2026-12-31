import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonRefresherContent, IonRefresher, RefresherCustomEvent, IonSearchbar } from "@ionic/angular";
import { DataTypes, UserModel } from '@pindder/contracts';
import { Subject } from 'rxjs';
import { ChatService } from '../../services/chat.service';
import { ChatList } from '@pindder/shared-ui';

@Component({
  selector: 'app-chats',
  imports: [IonSearchbar, IonRefresher, IonRefresherContent, IonContent, IonTitle, IonToolbar, IonHeader, ChatList],
  templateUrl: './chats.html',
  styleUrl: './chats.css',
})
export class Chats implements OnInit{
  private chatService = inject(ChatService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  chats: any[] = [];
  isLoading = signal<boolean>(true);
  private searchSubject = new Subject<string>();

  dataTypes = DataTypes;
  userModel: UserModel = 'User'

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
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading.set(false);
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
    console.log(convo);
    this.chatService.activeConversation.next(convo);
    this.router.navigate(['chat/', convo._id]);
  }

  async startConversation() {

    return;
  }
}
