import { Component, EventEmitter, inject, Input, OnInit, Output } from "@angular/core";
import { IonItem, IonContent, IonIcon, ModalController, IonInput, IonTextarea, IonList, IonLabel, IonNote } from "@ionic/angular";
import { IQuote, QuoteStatus } from "@pindder/contracts";
import { FormsModule } from "@angular/forms";
import { AppButton } from "../app-button/app-button";
import { addIcons } from "ionicons";
import { checkmarkOutline, closeOutline } from "ionicons/icons";

addIcons({
    'checkmark-outline': checkmarkOutline,
    'close-outline': closeOutline
});

@Component({
    selector: 'lib-quotation',
    imports: [IonContent, IonInput, IonItem, AppButton, FormsModule, IonIcon, IonTextarea, IonList, IonLabel, IonNote],
    templateUrl: './lib-quotation.html',
    styleUrl: './lib-quotation.css'
})
export class Quotation implements OnInit {
    @Input() quote!: IQuote;
    @Output() updateQuote = new EventEmitter<string>();

    private modalCtrl = inject(ModalController);

    quoteStatus = QuoteStatus;

    ngOnInit(): void {
        return;
    }

    dismissModal(stat?: string) {
        this.modalCtrl.dismiss(stat, 'selection');
    }
}