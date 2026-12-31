import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { IonItem, IonText, IonLabel, IonButton, IonIcon, IonBadge, IonAvatar } from "@ionic/angular";
import { IProfile } from '@pindder/contracts';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-profile-card',
  imports: [IonBadge, IonIcon, IonButton, IonLabel, IonText, IonItem, IonAvatar],
  templateUrl: './profile-card.html',
  styleUrl: './profile-card.css',
})
export class ProfileCard implements OnInit{
  @Input() profile!: IProfile;
  @Input() hideNotification = true;
  @Input() showBadge = true;
  @Output() action = new EventEmitter();

  private router = inject(Router);
  private notificationService = inject(NotificationService);

  totalUnread = this.notificationService.totalUnreadNotifications;

  launchProfile() {
    this.router.navigate(['/app/settings']);
  }

  async ngOnInit() {
    return;
  }
}
