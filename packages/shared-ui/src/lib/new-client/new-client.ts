import { Component, inject, Input, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { 
    IonContent, IonButton, IonInput, IonSelectOption, IonSelect, IonList, 
    IonItem, IonHeader, IonToolbar, IonTitle, IonButtons, IonIcon, 
    ModalController, IonNote, IonSpinner, IonText, IonLabel 
} from "@ionic/angular";
import { countries, Gender, IClient, ICountry } from '@pindder/contracts';
import { AppButton } from "../app-button/app-button";
import { SearchCountry } from "../search-country/search-country";
import { AddMeasurement } from "../add-measurement/add-measurement";

@Component({
    selector: 'lib-new-client',
    imports: [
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
        AppButton,
        IonNote
    ],
    templateUrl: './new-client.html',
    styleUrl: './new-client.css'
})
export class NewClient implements OnInit {
    @Input() isLoading = false;
    @Input() client!: IClient;

    private modalCtrl = inject(ModalController);

    countries = countries;
    genders = Object.keys(Gender);
    
    selectedCountry: ICountry = countries[38];
    
    ngOnInit(): void {
        console.log(this.client);
    }

    dismiss() {
        this.modalCtrl.dismiss(null, 'cancel');
    }

    async openMeasurementModal() {
        const modal = await this.modalCtrl.create({
            component: AddMeasurement
        });

        await modal.present();
    }

    async openCountrySearch() {
        const modal = await this.modalCtrl.create({
            component: SearchCountry
        });

        await modal.present();

        const { data } = await modal.onWillDismiss();

        if(data) {
            this.selectedCountry = data;
        }
    }

    submit() {
        this.modalCtrl.dismiss(this.client, 'client');
    }
}