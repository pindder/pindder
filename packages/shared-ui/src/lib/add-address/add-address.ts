import { Component, EventEmitter, inject, Input, OnInit, Output, ViewChild } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem, IonList, IonTitle, IonToolbar, ModalController, IonLabel, IonSearchbar, IonModal } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { IAddress, ICountry } from '@pindder/contracts';
import { countries } from '@pindder/contracts';
import { AppButton } from '../app-button/app-button';

@Component({
  selector: 'lib-add-address',
  imports: [IonModal, IonSearchbar, IonLabel, 
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonContent,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonIcon,
    AppButton,
  ],
  templateUrl: './add-address.html',
  styleUrl: './add-address.css',
})
export class AddAddress implements OnInit{
  @ViewChild('modal') modal!: IonModal;
  
  @Input() address!: IAddress;
  @Output() submitAddress = new EventEmitter();
  
  private modalCtrl = inject(ModalController);

  countries = countries;
  filteredCountries: ICountry[] = [...this.countries];

  ngOnInit(): void {
    return;
  }

  dismissModal() {
    this.modalCtrl.dismiss(this.address, 'dismiss');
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
    this.address.country = country.name;
  }
}
