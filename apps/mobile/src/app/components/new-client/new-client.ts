import { ChangeDetectorRef, Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonButton, IonInput, IonSelectOption, IonSelect, ToastController, IonList, IonItem, IonHeader, IonToolbar, IonTitle, IonButtons, IonIcon, ModalController, IonNote, IonSpinner, IonText, IonModal, IonSearchbar } from "@ionic/angular";
import { countries, DataTypes, Gender, IClient, ICountry, IResponse } from '@pindder/contracts';
import { ClientService } from '../../services/client.service';
import { HttpErrorResponse } from '@angular/common/http';
import { PrimaryButton } from '../primary-button/primary-button';
import { IonLabel } from "@ionic/angular";
import { Measurement } from '../measurement/measurement';

@Component({
  selector: 'app-new-client',
  imports: [
    IonSearchbar, 
    IonModal, 
    IonText, 
    IonSpinner, 
    IonLabel,
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonSelect,
    IonContent,
    FormsModule,
    IonSelectOption,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonIcon,
    PrimaryButton,
    IonNote
],
  templateUrl: './new-client.html',
  styleUrl: './new-client.css',
})
export class NewClient implements OnInit {
  @Output() closeModal = new EventEmitter();
  @Input() origin!: string;
  @Input() tailorId!: string;

  private clientService = inject(ClientService);
  private toastController = inject(ToastController);
  private modalCtrl = inject(ModalController);
  private cdr = inject(ChangeDetectorRef);

  countries = countries;
  filteredCountries = [...this.countries];
  selectedCountry = countries[38];

  client: IClient = {
    firstname: '',
    lastname: '',
    email: '',
    countryCode: countries[38].code,
    tel: '',
    referee: '',
    gender: '',
  };

  isLoading = false;
  genders: string[] = Object.keys(Gender);
  measurements: any[] = [];

  ngOnInit(): void {
    console.log(this.tailorId);
    if(this.tailorId) {
      this.client.referee = this.tailorId;
    }
  }

  onSearch($event: CustomEvent) {
    const query = ($event.detail.value ?? '').trim().toLowerCase();

    if (!query) {
      this.filteredCountries = [...this.countries];
      return;
    }

    this.filteredCountries = this.countries.filter(
      (country) =>
        country.name.toLowerCase().includes(query) ||
        country.code.toLowerCase().includes(query)
    );
  }

  resetCountries() {
    this.filteredCountries = [...this.countries];
  }
  
  selectCountry(country: ICountry) {
    this.client.countryCode = country.code;
    this.selectedCountry = country;
  }

  async presentToast(
    msg: string,
    color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
    position: 'top' | 'middle' | 'bottom'
  ) {
    const toast = await this.toastController.create({
      message: msg,
      duration: 5000,
      position: position,
      color: color,
      animated: true,
    });

    await toast.present();
  }

  async openMeasurementModal() {
    const modal = await this.modalCtrl.create({
      component: Measurement,
      componentProps: {
        parent: DataTypes.CLIENT,
        client_gender: this.client.gender,
        measurement_list: this.measurements
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      console.log(data);
      this.measurements = data;
      this.cdr.markForCheck();
    }
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  submit() {
    this.isLoading = true;
    if(this.measurements.length > 0) {
      this.client.measurements = this.measurements;
    }

    console.log(this.client);
    
    this.clientService.createClient(this.client).subscribe({
      next: (res: IResponse<IClient>) => {
        this.presentToast(res.msg, 'primary', 'top');
        //console.log(res.data);
        this.modalCtrl.dismiss(res.data, 'selected');
        this.isLoading = false;
      }, 
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.message, 'danger', 'bottom');
        this.isLoading = false;
      }
    });
  }
}
