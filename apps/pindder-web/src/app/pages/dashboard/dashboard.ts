import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { IonContent, IonText, IonCardContent, IonIcon, IonLabel, IonCard } from '@ionic/angular';
import { ProfileCard } from '../../components/profile-card/profile-card';
import { IProfile } from '@pindder/contracts';
import { AppService } from '../../services/app.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  imports: [IonCard, IonLabel, IonIcon, IonCardContent, IonText, IonContent, ProfileCard, NgClass],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private appService = inject(AppService);
  private cdr = inject(ChangeDetectorRef);

  profile!: IProfile;
  tiles = [
    {
      title: "Pending",
      icon: "hourglass-outline",
      count: 3,
      color: "medium"
    },
    {
      title: "Ongoing",
      icon: "time-outline",
      count: 2,
      color: "warning"
    },
    {
      title: "Completed",
      icon: "bag-check-outline",
      count: 5,
      color: "success"
    },
    {
      title: "Overdue",
      icon: "alarm-outline",
      count: 2,
      color: "danger"
    },
    {
      title: "Cancelled",
      icon: "bag-remove-outline",
      count: 1,
      color: "danger"
    }
  ];

  async ngOnInit() {
    this.profile = await this.appService.getProfile();
    this.cdr.markForCheck();
  }

  openNotifications() {
    return;
  }
}
