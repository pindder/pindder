import { ChangeDetectorRef, Component, inject, ViewChild } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, 
  ViewWillEnter, AlertController, IonSpinner, IonModal } from '@ionic/angular';
import { SubscriptionService } from '../../services/subscription.service';
import { DataTypes, IPlan, IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { AppService } from '../../services/app.service';
import { TokenService } from '../../services/token.service';
import { PricingCard, Subscription } from '@pindder/shared-ui';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';

@Component({
  selector: 'app-premium',
  imports: [IonModal, IonSpinner, IonHeader,
    IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
    IonContent, PricingCard, SuccessSheet, Subscription],
  templateUrl: './premium.html',
  styleUrl: './premium.css',
})
export class Premium implements ViewWillEnter{
  @ViewChild('modal') modal!: IonModal;

  private appService = inject(AppService);
  private tokenService = inject(TokenService);
  private subscriptionService = inject(SubscriptionService);
  private cdr = inject(ChangeDetectorRef);
  private alertController = inject(AlertController);

  packages: IPlan[] = [];
  sub!: any;
  isAuthenticated!: boolean;
  isNative!: boolean;
  isLoading = true;
  profile!: IProfile;

  async ionViewWillEnter() {
    this.isAuthenticated = await this.tokenService.isAuthenticated();

    if(!this.isAuthenticated) {
      return;
    }

    this.profile = await this.appService.getProfile();

    if(this.profile.sub) {
      this.getSubscription();
    } else {
      this.fetchPlans();
    }
    
    
    this.isNative = Capacitor.isNativePlatform();
  }

  async presentPaymentAlert(authorizationUrl: string) {
    const alert = await this.alertController.create({
      header: 'Proceed to Payment',
      message: 'You are about to be redirected to Paystack to complete your secure payment for.',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'Proceed',
          handler: async () => {
            // Open Paystack external checkout page safely inside the app/device browser
            await Browser.open({ url: authorizationUrl });
          },
        },
      ],
    });

    await alert.present();
    this.cdr.markForCheck();
  }

  fetchPlans() {
    this.isLoading = true;
    this.subscriptionService.fetchPlans().subscribe({
      next: (response: IResponse<any>) => {
        //console.log(response);
        this.packages = response.data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
      }
    })
  }

  getSubscription() {
    if(!this.profile || !this.profile._id) {
      return;
    }

    this.subscriptionService.getUserSubscription(this.profile._id).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          this.sub = response.data;
          this.cdr.markForCheck();
        }
      },
      error: (error: HttpErrorResponse) => {console.log(error);}
    })
  }

  fetchSubscriptionPlan() {
    return;
  }

  async initSub(plan_id: string) {
    // console.log("This is native platform:::", Capacitor.isNativePlatform());
    if(Capacitor.isNativePlatform()) {
      this.modal.present();
    } else {
      // this.modal.present();
      // this.createCheckoutSession(plan_id);
      const res:any = await this.subscriptionService.initiateSubscription(plan_id);

      if (res && res.url) {
        console.log(res)
        Browser.open({ url: res.url, presentationStyle: 'fullscreen' });
      };
    }
  }

  closeModal() {
    this.modal.dismiss();
  }

  async createCheckoutSession(plan_id: string) {
    const res: any = await this.appService.stripeCheckoutSession(DataTypes.SUBSCRIPTION, plan_id);

    // console.log(res);
    if (res && res.url) {
      console.log(res)
      Browser.open({ url: res.url, windowName: '', presentationStyle: 'fullscreen' });
    }
  }
}
