import { DragDropModule } from '@angular/cdk/drag-drop';
import { ChangeDetectorRef, Component, EnvironmentInjector, inject, signal, ViewChild } from '@angular/core';
import { IonContent, IonFabButton, IonFab, IonIcon, IonList, IonActionSheet,
  ViewWillEnter, ModalController, ToastController, IonSpinner, IonModal } from "@ionic/angular";
import { ReferralBlock } from "../../components/referral-block/referral-block";
import { DataTile } from "../../components/data-tile/data-tile";
import { NotificationTile } from "../../components/notification-tile/notification-tile";
import { NewClient } from "../../components/new-client/new-client";
import { NewOrder } from "../../components/new-order/new-order";
import { NewDesign } from "../../components/new-design/new-design";
import { TokenService } from '../../services/token.service';
import { Router } from '@angular/router';
import { ProfileCard } from '../../components/profile-card/profile-card';
import { EmptyState } from '../../components/empty-state/empty-state';
import { INotification, IProfile, IResponse } from '@pindder/contracts';
import { NotificationService } from '../../services/notification.service';
import { SseService } from '../../services/sse.service';
import { EarningsCard } from '../../components/earnings-card/earnings-card';
import { Share } from '@capacitor/share';
import { addIcons } from 'ionicons';
import { addOutline, alarmOutline, bagAddOutline, bagCheckOutline, bagRemoveOutline, colorPaletteOutline, hourglassOutline, notificationsOffOutline, personAddOutline, timeOutline } from 'ionicons/icons';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';

addIcons({
  'hourglass-outline': hourglassOutline,
  'time-outline': timeOutline,
  'alarm-outline': alarmOutline,
  'bag-remove-outline': bagRemoveOutline,
  'bag-check-outline': bagCheckOutline,
  'notifications-off-outline': notificationsOffOutline,
  'add-outline': addOutline,
  'person-add-outline': personAddOutline,
  'bag-add-outline': bagAddOutline,
  'color-palette-outline': colorPaletteOutline,
})

@Component({
  selector: 'app-dashboard',
  imports: [IonModal,
    IonSpinner,
    IonActionSheet,
    IonList,
    IonIcon,
    IonFab,
    IonFabButton,
    IonContent,
    DragDropModule,
    ReferralBlock,
    DataTile,
    NotificationTile,
    ProfileCard,
    EmptyState,
    EarningsCard, SuccessSheet],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements ViewWillEnter{
  @ViewChild('infoModal') infoModal!: IonModal;

  private notificationService = inject(NotificationService);
  private sseService = inject(SseService);

  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private tokenService = inject(TokenService);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);

  profile!: IProfile;
  environmentInjector = inject(EnvironmentInjector);
  presentingElement!: HTMLElement | null;
  userBalance = signal<number>(0);
  
  modalContent = signal<string>("");
  isActionSheetOpen = signal<boolean>(false);
  isModalOpen = signal<boolean>(false);
  actionSheetButtons = [
    {
      text: 'New Client',
      icon: 'person-add-outline',
      handler: async () => {
        if(!this.profile.catalogUrl) {
          this.infoModal.present();
          return;
        }

        const modal = await this.modalCtrl.create({
          component: NewClient,
        });

        await modal.present()
      },
      // role: 'destructive',
      data: {
        action: 'create',
      },
    },
    {
      text: 'New Style',
      icon: 'color-palette-outline',
      handler: async () => {
        if(!this.profile.catalogUrl) {
          this.infoModal.present();
          return;
        }

        const modal = await this.modalCtrl.create({
          component: NewDesign,
        });

        await modal.present()
      },
    },
    {
      text: 'New Order',
      icon: 'bag-add-outline',
      handler: async () => {
        if(!this.profile.bankDetail) {
          this.infoModal.present();
          return;
        }

        const modal = await this.modalCtrl.create({
          component: NewOrder,
        });

        await modal.present()
      },
    },
  ];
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
  notifications: INotification[] = [];
  referralLink!: string;
  isSharingSupported = signal<boolean>(false);
  isLoading = signal<boolean>(true);
  
  ionViewWillEnter(): void {
    this.loadProfile();
  }

  async loadProfile() {
    const profile = await this.tokenService.getProfile();
    if(profile) {
      this.profile = JSON.parse(profile);
      if(this.profile._id) {
        this.sseService.connectToNotificationStream(this.profile._id)
        this.sseService.connectProfileUpdateStream(this.profile._id);
      };
    }
    
    this.cdr.markForCheck();
    this.fetchNotifications();

    try {
      // Check if the current platform/browser supports sharing
      const result = await Share.canShare();
      this.isSharingSupported.set(result.value);
    } catch (error) {
      console.error('Error checking share capability:', error);
      this.isSharingSupported.set(false);
    }
  }

  fetchNotifications() {
    this.isLoading.set(true);
    if(!this.profile._id) {
      this.isLoading.set(false);
      return;
    }

    this.notificationService.getNotifications(this.profile._id).subscribe({
      next: (res: IResponse<INotification[]>) => {
        if(res.data) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 7);

          // Convert yesterday to a timestamp number for safe comparison
          // Checking for recent notifications within the last week and are not read
          const yesterdayTimestamp = yesterday.getTime();
          this.notifications = res.data.filter(notification => notification.read === false && new Date(notification.createdAt).getTime() >= yesterdayTimestamp)
          if(res.meta?.totalNotificationsUnread)
            this.notificationService.totalUnreadNotifications.set(res.meta?.totalNotificationsUnread);
          // console.log(this.notifications);
        }
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.error('Error fetching notifications:', error);
        this.isLoading.set(false);
      }
    });
  }

  openNotifications() {
    this.router.navigate(['notifications']);
  }

  clearRecentNotifications() {
    this.notifications = [];
  }

  gotoOrder($event: any) {
    this.router.navigate(['app/orders'], { queryParams: { status: $event }});
  }

  gotoEarn() {
    this.router.navigate(['app/referrals']);
  }

  gotoTransactions() {
    this.router.navigate(['app/transactions']);
  }

  async openActionSheet() {
    this.isActionSheetOpen.set(true);
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  async shareLink() {
    if (!this.isSharingSupported()) return;

    try {
      await Share.share({
        title: 'Check out pindder!',
        text: 'Hey, kindly check out my design catalog on pindder.',
        url: this.profile.catalogUrl ?? '', // The link you want to share
        dialogTitle: 'Share pindder with friends', // Android only title for the popup
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }

  async copyToClipboard(): Promise<void> {
    if(!this.profile.catalogUrl) {
      await this.showToast('No referral link available to copy.');
      return;
    }

    try {
      await navigator.clipboard.writeText(this.profile.catalogUrl);
      await this.showToast('Referral link copied to clipboard!');
    } catch (err: any) {
      console.log(err);
      await this.showToast('Failed to copy link. Please copy manually.');
    }
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom',
      color: 'dark'
    });
    await toast.present();
  }
}
