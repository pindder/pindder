import { ChangeDetectorRef, Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { SubscriptionService } from '../../services/subscription.service';
import { HttpErrorResponse } from '@angular/common/http';
import { IProfile, IResponse } from '@pindder/contracts';
import { AlertController, ToastController, ViewWillEnter, IonIcon, IonList, IonItem } from '@ionic/angular';
import { AppService } from '../../services/app.service';
import { AppButton } from '@pindder/shared-ui';

@Component({
  selector: 'app-subscription',
  imports: [IonIcon, AppButton, IonList, IonItem],
  templateUrl: './subscription.html',
  styleUrl: './subscription.css',
})
export class Subscription implements OnInit, ViewWillEnter{
  @Input() isLoading!: boolean;
  @Output() updateLoaderState = new EventEmitter();

  private appService = inject(AppService);
  private subscriptionService = inject(SubscriptionService);
  private cdr = inject(ChangeDetectorRef);

  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  profile!: IProfile;
  sub!: any;

  ionViewWillEnter(): void {
    this.getSubscription();
  }

  async ngOnInit() {
    this.profile = await this.appService.getProfile();
    this.getSubscription();
  }

  getSubscription() {
    if(!this.profile || !this.profile._id) {
      return;
    }

    this.subscriptionService.getUserSubscription(this.profile._id).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          this.sub = response.data;
          this.updateLoaderState.emit();
          this.cdr.markForCheck();
        }
      },
      error: (error: HttpErrorResponse) => {console.log(error);}
    })
  }

  cancelSubscription() {
    this.subscriptionService
    .cancelSubscription(this.sub._id)
    .then((res) => {
      console.log(res);
    })
    .catch((error: any) => {
      console.log(error);
    })
    .finally(() => {
      console.log(`Subscription cancelled successfully!`);
    })
  }

  async presentToast(
    msg: string,
    color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
    position: 'top' | 'middle' | 'bottom'
  ) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 5000,
      position: position,
      color: color,
      animated: true,
    });

    await toast.present();
  }

  async presentConfirmationAlert() {
    const alert = await this.alertCtrl.create({
      header: `Confirm Action`,
      message: `Are you sure you want to cancel your subscription?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Proceed',
          role: 'confirm',
          handler: () => {
            this.cancelSubscription();
          }
        }
      ]
    });

    await alert.present();
  }
}
