import { Component, inject, Input } from "@angular/core";
import { IonItem, IonContent, IonIcon, ModalController, IonInput, IonTextarea } from "@ionic/angular";
import { IQuote } from "@pindder/contracts";
import { AppButton } from "../app-button/app-button";
import { FormsModule } from "@angular/forms";


@Component({
    selector: 'lib-quote',
    imports: [IonContent, IonInput, IonItem, AppButton, FormsModule, IonIcon, IonTextarea],
    templateUrl: './lib-quote.html',
    styleUrl: './lib-quote.css'
})
export class Quote {
    private modalCtrl = inject(ModalController);

    @Input() quote!: IQuote;

    dismissModal() {
        this.modalCtrl.dismiss(this.quote, 'quotation');
    }
}