import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { PricingCard, Subscription } from '@pindder/shared-ui';
import { AppService } from '../../services/app.service';
import { IProfile, IResponse } from '@pindder/contracts';
import { PlanService } from '../../services/plan.service';
import { Capacitor } from '@capacitor/core';
import { IonHeader, IonContent, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSpinner, AlertController, ToastController } from '@ionic/angular';
import { SubscriptionService } from '../../services/subscription.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-premium',
  imports: [IonSpinner, IonContent, PricingCard, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, Subscription],
  templateUrl: './premium.html',
  styleUrl: './premium.css',
})
export class Premium implements OnInit {
  private planService = inject(PlanService);
  private subscriptionService = inject(SubscriptionService);
  private appService = inject(AppService);
  private cdr = inject(ChangeDetectorRef);
  
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  profile!: IProfile;
  plans = this.planService.plans;
  isLoading = true;
  sub!: any;
  isNative = Capacitor.isNativePlatform();

  async ngOnInit() {  
    this.profile = await this.appService.getProfile();
    if(this.profile.sub) {
      this.getSubscription();
    } else {
      if(!this.planService.isLoaded()) {
        this.fetchPlans();
      }
    }
    this.cdr.markForCheck();
  }

  fetchPlans() {
    this.planService.fetchPlans().subscribe({
      next: (response) => {
        if(response.data) {
          this.planService.plans.set(response.data);
          this.planService.isLoaded.set(true);
        }
        
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error) => {
        console.log(error);
        this.isLoading = false;
      }
    });
  }

  async initSub(plan_id: string) {
    // console.log("This is native platform:::", Capacitor.isNativePlatform());
    if(Capacitor.isNativePlatform()) {
      return;
    } else {
      const res:any = await this.subscriptionService.initiateSubscription(plan_id);
      if (res && res.url) {
        Browser.open({ url: res.url, presentationStyle: 'fullscreen' });
      };
    }
  }

  getSubscription() {
    if(!this.profile || !this.profile._id) {
      return;
    }

    this.subscriptionService.getUserSubscription(this.profile._id).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          this.sub = response.data;
          this.isLoading = false;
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
