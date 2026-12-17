import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { PricingCard } from '@pindder/shared-ui';
import { AppService } from '../../services/app.service';
import { IProfile } from '@pindder/contracts';
import { PlanService } from '../../services/plan.service';
import { Capacitor } from '@capacitor/core';
import { IonHeader, IonContent, IonToolbar, IonButtons, IonBackButton, IonTitle, IonSpinner } from '@ionic/angular';
import { Subscription } from '../subscription/subscription';
import { SubscriptionService } from '../../services/subscription.service';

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

  profile!: IProfile;
  plans = this.planService.plans;
  isLoading = true;

  async ngOnInit() {  
    this.profile = await this.appService.getProfile();
    if(!this.profile.sub && !this.planService.isLoaded()) {
      this.fetchPlans();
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
}
