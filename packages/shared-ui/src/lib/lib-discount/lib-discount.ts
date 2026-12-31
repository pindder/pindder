import { Component, inject, Input, OnInit, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ModalController, IonHeader, IonToolbar, IonTitle, IonContent, IonList, IonItem, IonIcon, IonButton, IonInput, IonButtons, IonToggle, IonModal, IonItemSliding, IonLabel, IonText, IonItemOptions, IonItemOption, IonNote, IonTextarea } from "@ionic/angular";
import { IDiscount } from "@pindder/contracts";
import { AppButton } from "../app-button/app-button";

@Component({
    selector: 'lib-discount',
    imports: [IonItemOption, IonItemOptions, IonText, IonLabel, IonItemSliding, IonModal,
    IonButtons, IonInput, IonButton, IonIcon, IonItem, IonList,
    IonContent, IonTitle, IonToolbar, IonHeader, FormsModule, AppButton,
    IonToggle, IonNote, IonTextarea],
    templateUrl: './lib-discount.html',
    styleUrl: './lib-discount.css'
})
export class Discount implements OnInit{
    @ViewChild('modal') modal!: IonModal;
    @Input() discounts!: IDiscount[];

    private modalCtrl = inject(ModalController);
    
    discount!: IDiscount;
    editing = false;

    ngOnInit(): void {
        this.initDiscount();
    }

    initDiscount() {
        this.discount = {
            percentage: 0,
            hide: false,
            description: '',
            triggerCount: 0
        };
    }

    dismissModal() {
        this.modalCtrl.dismiss(this.discounts, 'discountValue');
    }

    editDiscount(index: number) {
        this.editing = true;
        this.discount = this.discounts[index];
        this.modal.present();
    }

    deleteDiscount(index: number) {
        this.discounts.splice(index, 1);
    }

    saveDiscount() {
        this.discounts.push(this.discount);
        this.initDiscount();
        console.log(this.discounts);
        this.modal.dismiss();
    }
}
