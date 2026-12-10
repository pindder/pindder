import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonItem, 
  IonList, IonTitle, IonToolbar, ViewWillEnter, 
  IonLabel, IonNote, IonIcon, 
  IonSpinner} from '@ionic/angular';
import { AppService } from '../../services/app.service';
import { TokenService } from '../../services/token.service';
import { IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { EmptyState } from '@pindder/shared-ui';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import { ellipse, arrowBackOutline, documentTextOutline, chevronForwardOutline, fileTrayFullOutline } from 'ionicons/icons';

addIcons({
  'arrow-back-outline': arrowBackOutline,
  'document-text-outline': documentTextOutline,
  'ellipse': ellipse,
  'chevron-forward-outline': chevronForwardOutline,
  'file-tray-full-outline': fileTrayFullOutline,
});

@Component({
  selector: 'app-transactions',
  imports: [IonIcon, IonNote, IonLabel, IonContent, 
    IonHeader, IonToolbar, IonTitle, IonButtons, 
    IonBackButton, IonList, IonItem, EmptyState,
    IonSpinner
  ],
  templateUrl: './transactions.html',
  styleUrl: './transactions.css',
})
export class Transactions implements ViewWillEnter{
  private cdr = inject(ChangeDetectorRef);
  private appService = inject(AppService);
  private tokenService = inject(TokenService);
  private router = inject(Router);

  profile!: IProfile;
  transactions: any[] = [];
  isLoading = true;

  ionViewWillEnter(): void {
    this.loadProfile();
  }

  async loadProfile() {
    const profile = await this.tokenService.getProfile();

    if(profile) {
      this.profile = JSON.parse(profile);
      this.fetchTransactions();
    }
  }

  fetchTransactions() {
    if(!this.profile._id) {
      return;
    }

    this.appService.getTransactions(this.profile._id).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          // console.log(response.data);
          this.transactions = response.data;
        }
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  viewTransaction(transaction: any) {
    this.router.navigate(['app/transactions/', transaction._id]);
  }
}
