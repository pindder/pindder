import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { IonHeader, IonToolbar, IonContent, IonList, IonItem, IonInput, ViewWillEnter, IonSelect, IonSelectOption, IonButtons, IonTitle, IonBackButton, IonSpinner, IonActionSheet, IonLabel, ModalController, IonNote, IonIcon, IonText, RefresherCustomEvent, IonRefresherContent, IonRefresher } from '@ionic/angular';
import { countries, Gender, IClient, ICountry, IResponse } from '@pindder/contracts';
import { ClientService } from '../../services/client.service';
import { HttpErrorResponse } from '@angular/common/http';
import { addIcons } from 'ionicons';
import { addOutline, chevronForwardOutline, ellipse, saveOutline } from 'ionicons/icons';
import { AddMeasurement, AppButton, SearchCountry } from '@pindder/shared-ui';

addIcons({
  'chevron-forward-outline': chevronForwardOutline,
  'add-outline': addOutline,
  'ellipse': ellipse,
  'save-outline': saveOutline
});

@Component({
  selector: 'app-view-client',
  imports: [IonRefresher, IonRefresherContent, IonText, IonIcon, 
    IonActionSheet, IonSpinner, IonButtons,
    IonBackButton, IonTitle,
    IonContent, IonHeader, IonToolbar,
    IonList, IonItem, IonInput, FormsModule,
    IonSelect, IonSelectOption,
    IonSpinner,
    IonLabel, AppButton,
    IonNote],
  templateUrl: './view-client.html',
  styleUrl: './view-client.css',
})
export class ViewClient implements ViewWillEnter {
  private ar = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private clientService = inject(ClientService);
  private router = inject(Router);
  private modalCtrl = inject(ModalController);

  countries = countries;
  selectedCountry = countries[38];

  client!: IClient;
  client_id!: string;
  isLoading = true;
  genders: string[] = Object.keys(Gender);
  canDismiss = signal<boolean>(false);
  presentingElement!: HTMLElement | null;
  measurements: any;
  isActionSheetOpen = signal<boolean>(false);
  modalContent = signal<string>("");
  actionSheetButtons = [
    // {
    //   text: 'Create Measurement',
    //   icon: 'add-outline',
    //   handler: () => {
    //     this.openMeasurementModal();
    //   },
    // },
    // {
    //   text: 'Create Order',
    //   icon: 'bag-add-outline',
    //   handler: () => {
    //     this.router.navigate(['app/orders'], {
    //       queryParams: {
    //         client: this.client_id
    //       }
    //     })
    //   },
    // },
    // {
    //   text: 'Delete Client',
    //   icon: 'trash-outline',
    //   role: 'destructive',
    //   handler: () => {
    
    //   },
    // },
  ];

  ionViewWillEnter(): void {
    this.presentingElement = document.querySelector('.ion-page');
    this.client_id = this.ar.snapshot.params['id'];
    this.fetchClient();
  }
  
  selectCountry(country: ICountry) {
    this.client.countryCode = country.code;
    this.selectedCountry = country;
    this.cdr.markForCheck();
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchClient(event);
  }

  fetchClient(refresher?: RefresherCustomEvent) {
    this.isLoading = true;
    this.clientService.fetchClient(this.client_id).subscribe({
      next: (res: IResponse<any>) => {
        this.client = res.data;
        this.measurements = res.data.measurements;
        
        const country = this.countries.find(c => c.code === res.data?.countryCode);

        if(country) {
          this.selectedCountry = country;
        }
        
        //console.log(res.data);
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });

    if(refresher) {
      refresher.target.complete();
    }
  }

  async openActionSheet() {
    this.isActionSheetOpen.set(true);
  }

  async openMeasurementModal() {
    const modal = await this.modalCtrl.create({
      component: AddMeasurement,
      componentProps: {
        client_id: this.client_id,
        client_gender: this.client.gender
      }
    });

    await modal.present();
  }

  async openCountriesModal() {
    const modal = await this.modalCtrl.create({
      component: SearchCountry,
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      this.selectCountry(data);
    }
  }

  async openOrdersModal() {
    const modal = await this.modalCtrl.create({
      component: AddMeasurement,
      componentProps: {
        client_id: this.client_id
      }
    });

    await modal.present();

    //Listen for the dismiss 
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.router.navigate(['app/orders/'], {
        queryParams: {
          client: data
        }
      });
    }

    this.cdr.markForCheck();
  }

  submit() {
    this.isLoading = true;
    this.clientService.updateClient(this.client._id!, this.client).subscribe({
      next: (res: IResponse<any>) => {
        this.client = res.data;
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
}
