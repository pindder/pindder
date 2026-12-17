import { Component, EventEmitter, inject, Input, OnInit, Output, signal } from '@angular/core';
import { IonList, IonItem, IonIcon, IonItemSliding, IonAvatar, IonLabel, 
  IonItemOptions, ViewWillEnter, IonHeader, IonListHeader, IonTitle, 
  IonToolbar, IonContent, IonItemOption, ModalController, IonNote, 
  ToastController, IonModal, IonItemGroup, IonItemDivider, AlertController, IonSelect, 
  IonSelectOption, IonText, IonSpinner } from "@ionic/angular";
import { DataTypes, DesignTypes, IDesign, IOrderItem, IOrderStyle, IPayment, OrderStatus, PaymentMethods } from '@pindder/contracts';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Share } from '@capacitor/share';
import { AppButton } from '../app-button/app-button';

@Component({
  selector: 'lib-preview',
  imports: [IonSpinner, IonText, 
    IonHeader, IonItemOptions, IonLabel, IonAvatar, IonItemSliding,
    IonIcon, IonItem, IonList, IonListHeader,
    IonTitle, IonToolbar, IonContent, IonItemOption,
    IonToolbar, IonContent, IonItemOption, DatePipe,
    IonNote, IonModal, IonNote,
    IonItemGroup, TitleCasePipe, FormsModule,
    IonItemDivider, IonSelect, IonSelectOption,
    AppButton
],
  templateUrl: './preview.html',
  styleUrl: './preview.css',
})
export class Preview implements ViewWillEnter, OnInit{
    @Input() client_id!: string;
    @Input() order!: IOrderItem | any;
    @Input() isPreview = false;
    @Input() isGeneratingPaymentLink = false;
    
    @Output() cancelOrder = new EventEmitter();
    @Output() launchMeasurementModal = new EventEmitter();
    @Output() updateStatus = new EventEmitter<string>();
    @Output() makePayment = new EventEmitter();
    @Output() copyPaymentLink = new EventEmitter();
    @Output() sharePaymentLink = new EventEmitter();
    @Output() repeatOrder = new EventEmitter();
    @Output() action = new EventEmitter();

    private modalCtrl = inject(ModalController);
    private toastCtrl = inject(ToastController);
    private alertCtrl = inject(AlertController);

    //order!: IOrderItem | any;
    
    orderStatuses = OrderStatus;
    orderStatus = Object.keys(OrderStatus);
    isModalOpen = false;

    payment!: IPayment[];
    selectedStyleIndex!: number;
    selectedStyle!: IOrderStyle;

    designTypes = DesignTypes;
    paymentMethod = PaymentMethods;

    isSharingSupported = signal<boolean>(false);

    ionViewWillEnter(): void {
        return;
    }

    async ngOnInit() {
        try {
            // Check if the current platform/browser supports sharing
            const result = await Share.canShare();
            this.isSharingSupported.set(result.value);
        } catch (error) {
            console.error('Error checking share capability:', error);
            this.isSharingSupported.set(false);
        }
    }

    dismissModal() {
        this.modalCtrl.dismiss(null, 'cancel');
    }

    viewDesignDetails(design?: IDesign) {
        return;
    }

    async presentDeleteAlert() {
        const alert = await this.alertCtrl.create({
        header: `Cancel Order`,
        message: `Are you sure you want to cancel this ${DataTypes.ORDER}?`,
        buttons: [
            {
            text: 'Cancel',
            role: 'cancel'
            },
            {
            text: 'Proceed',
            role: 'confirm',
            handler: () => {
                this.cancelOrder.emit();
            }
            }
        ]
        });

        await alert.present();
    }

    cancel() {
        this.presentDeleteAlert();
    }

    async presentToast(
        msg: string,
        color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
        position: 'top' | 'middle' | 'bottom'
    ) {
        const toast = await this.toastCtrl.create({
        message: msg,
        duration: 5000,
        position: position,
        color: color,
        animated: true,
        });

        await toast.present();
    }

    async viewStyleDetail(style: IOrderStyle) {
        this.selectedStyle = style;
        //console.log(this.selectedStyle);
        this.isModalOpen = true;
    }
    
    // Ensures checkmark icon is readable on light vs dark colors
    getContrastColor(hex: string): string {
        const cleanHex = hex.replace('#', '');
        const r = parseInt(cleanHex.substring(0, 2), 16);
        const g = parseInt(cleanHex.substring(2, 4), 16);
        const b = parseInt(cleanHex.substring(4, 6), 16);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness > 180 ? '#000000' : '#FFFFFF';
    }

    updateOrderStatus(status: string) {
        if(status === this.orderStatuses.CANCELLED) {
            this.presentDeleteAlert()
        } else {
            this.updateStatus.emit(status)
        }
    }
}
