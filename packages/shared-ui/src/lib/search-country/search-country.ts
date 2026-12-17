import { Component, inject } from "@angular/core";
import { IonContent, IonHeader, IonItem, IonLabel, IonList, IonSearchbar, ModalController, IonButton, IonIcon } from "@ionic/angular";
import { countries, ICountry } from "@pindder/contracts";

@Component({
  selector: 'lib-search-country',
  imports: [IonHeader, IonContent, IonList, IonItem, IonSearchbar, IonLabel, IonButton, IonIcon],
  templateUrl: './search-country.html',
  styleUrl: './search-country.css',
})
export class SearchCountry {
    private modalCtrl = inject(ModalController);

    countries = countries;
    filteredCountries = [...this.countries];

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
        this.modalCtrl.dismiss(country, 'selected');
    }

    dismissModal() {
        this.modalCtrl.dismiss();
    }
}