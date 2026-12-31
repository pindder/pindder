import { ChangeDetectorRef, Component, EventEmitter, inject, Input, OnInit, Output, signal, ViewChild } from '@angular/core';
import { IonList, IonItem, IonIcon, IonItemSliding, IonLabel, 
  IonItemOptions, ViewWillEnter, IonHeader, IonButtons, IonTitle, 
  IonToolbar, IonContent, IonItemOption, ModalController, IonBackButton, IonNote, 
  ToastController, IonModal, IonItemGroup, IonItemDivider, AlertController, IonSelect, 
  IonSelectOption, IonSpinner, IonText, IonRefresherContent, IonRefresher, 
  RefresherCustomEvent, IonButton } from "@ionic/angular";
import { OrderService } from '../../services/order.service';
import { HttpErrorResponse } from '@angular/common/http';
import { AccountTypes, DataTypes, DesignTypes, IDesign, IOrder, IQuote, IResponse, NewConversation, OrderStatus, PaymentMethods } from '@pindder/contracts';
import { ActivatedRoute, Router } from '@angular/router';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { Measurement } from '../../components/measurement/measurement';
import { AppService } from '../../services/app.service';
import { FormsModule } from '@angular/forms';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { addIcons } from 'ionicons';
import { ellipse, gridOutline, bagHandleOutline, peopleOutline, 
  colorPaletteOutline, personOutline, calendarNumberOutline, 
  checkmarkCircleOutline, closeCircleOutline, shareSocialOutline, 
  copyOutline, arrowBackOutline, closeOutline, walletOutline, pricetagsOutline, 
  attachOutline,
  cashOutline,
  cardOutline,
  storefrontOutline,
  chevronDownOutline,
  chevronForwardOutline,
  chevronBackOutline} from 'ionicons/icons';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';
import { ErrorSheet } from '../../components/error-sheet/error-sheet';
import { DesignView } from '../design-view/design-view';
import { Quotation } from '@pindder/shared-ui';
import { ChatService } from '../../services/chat.service';

addIcons({
  'ellipse': ellipse,
  'close-outline': closeOutline,
  'grid-outline': gridOutline,
  'bag-handle-outline': bagHandleOutline,
  'people-outline': peopleOutline,
  'color-palette-outline': colorPaletteOutline,
  'person-outline': personOutline,
  'calendar-number-outline': calendarNumberOutline,
  'checkmark-circle-outline': checkmarkCircleOutline,
  'close-circle-outline': closeCircleOutline,
  'share-social-outline': shareSocialOutline,
  'copy-outline': copyOutline,
  'arrow-back-outline': arrowBackOutline,
  'wallet-outline': walletOutline,
  'pricetags-outline': pricetagsOutline,
  'attach-outline': attachOutline,
  'cash-outline': cashOutline,
  'card-outline': cardOutline,
  'storefront-outline': storefrontOutline,
  'chevron-down-outline': chevronDownOutline,
  'chevron-forward-outline': chevronForwardOutline,
  'chevron-back-outline': chevronBackOutline
});

@Component({
  selector: 'app-order-view',
  imports: [IonButton, IonRefresher, IonRefresherContent, IonText, IonSpinner,
    IonHeader, IonItemOptions, IonLabel, IonItemSliding,
    IonIcon, IonItem, IonList, IonButtons,
    IonTitle, IonToolbar, IonContent, IonItemOption, IonBackButton,
    IonToolbar, IonContent, IonItemOption, IonBackButton, DatePipe,
    IonNote, PrimaryButton, IonModal, IonNote,
    IonItemGroup, TitleCasePipe, FormsModule,
    IonItemDivider, IonSelect, IonSelectOption, SuccessSheet, ErrorSheet],
  templateUrl: './order-view.html',
  styleUrl: './order-view.css',
})
export class OrderView implements ViewWillEnter, OnInit{
  @ViewChild('modalConfirmation') modal!: IonModal;

  @Input() order!: IOrder | any;
  @Input() isPreview = false;
  @Output() action = new EventEmitter();

  private orderService = inject(OrderService);
  private ar = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);
  private appService = inject(AppService);
  private chatService = inject(ChatService);
  private router = inject(Router);

  client_id!: string;
  orderStatuses = OrderStatus;
  orderStatus = Object.keys(OrderStatus);
  isModalOpen = false;
  isLoading = signal<boolean>(false);
  isGeneratingPaymentLink = false;
  newConversation!: NewConversation;

  selectedStyleIndex!: number;
  selectedStyle!: IDesign;

  designTypes = DesignTypes;
  paymentMethod = PaymentMethods;

  isSharingSupported = signal<boolean>(false);
  isNative = Capacitor.isNativePlatform();
  paymentLink!: string;

  accountType = AccountTypes;

  ionViewWillEnter(): void {
    const client = this.ar.snapshot.paramMap.get('id');
    
    if(client) {
      this.client_id = client;
      this.fetchOrder();
    }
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

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchOrder(event);
  }

  fetchOrder(refresher?: RefresherCustomEvent) {
    this.isLoading.set(true);
    this.orderService.fetchOrder(this.client_id).subscribe({
      next: (res: IResponse<IOrder>) => {
        this.order = res.data;
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading.set(false);
      }
    });

    if(refresher) {
      refresher.target.complete();
    }
  }

  async sharePaymentLink() {
    if (!this.isSharingSupported()) return;
    if(!this.paymentLink) return;

    try {
      await Share.share({
        title: 'Pindder: Order Payment!',
        text: 'Hey, kindly complete your payment through the link.',
        url: this.paymentLink, 
        dialogTitle: 'Pindder payment', // Android only title for the popup
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  viewDesignDetail(design: IDesign) {
    this.selectedStyle = design;
    this.isModalOpen = !this.isModalOpen;
  }

  async flwCheckout() {
    this.isGeneratingPaymentLink = true;
    const res: any = await this.appService.flwCheckout(this.order._id);

    // console.log(res);
    if (res && res.data.link) {
      this.isGeneratingPaymentLink = false;
      this.paymentLink = res.data.link;
      this.modal.present();
    } else {
      this.isGeneratingPaymentLink = false;
    }
  }

  viewPaymentLink() {
    this.sharePaymentLink()
  }

  async copyPaymentLinkToClipboard(payment_url?: string): Promise<void> {
    try {
      //await navigator.clipboard.writeText(this.payment[0].responsePayload.authorization_url);
      navigator.clipboard.writeText(payment_url ?? '')
      await this.showToast('Payment link copied to clipboard!');
    } catch (err) {
      await this.showToast('Failed to copy link. Please copy manually.');
      console.log(err);
    }
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom',
      color: 'dark'
    });
    await toast.present();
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
            this.cancelOrder();
          }
        }
      ]
    });

    await alert.present();
  }

  cancelOrder() {
    this.orderService.cancelOrder(this.order._id).subscribe({
      next: (res) => {
        this.presentToast(res.msg, 'danger', 'top');
        this.router.navigate(['app/orders']);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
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

  async openMeasurementModal() {
    const modal = await this.modalCtrl.create({
      component: Measurement,
      componentProps: {
        client_id: this.order.client._id,
        client_gender: this.order.client.gender
      }
    });

    await modal.present();
  }

  async viewStyleDetail(style: IDesign) {
    const modal = await this.modalCtrl.create({
      component: DesignView,
      canDismiss: true,
      componentProps: {
        design: style,
        dataType: DataTypes.ORDER
      }
    });

    await modal.present();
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

  updateOrderStatus() {
    this.orderService.updateOrderStatus(this.order._id, this.order.status).subscribe({
      next: (response: IResponse<any>) => {
        console.log(response);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  updateQuote(quote: IQuote) {
    this.isLoading.set(true);
    this.orderService.updateOrderQuote(quote).subscribe({
      next: (response: IResponse<IQuote>) => {
        if(response.data) {
          this.presentToast(response.msg, 'primary', 'top');
          this.isLoading.set(false);
          this.cdr.markForCheck()
        }
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading.set(false);
        this.cdr.markForCheck()
      }
    })
  }

  async viewQuote(quote: IQuote) {
    const modal = await this.modalCtrl.create({
      component: Quotation,
      componentProps: {
        quote: quote
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      quote.status = data;
      this.updateQuote(data);
    }
  }

  repeatOrder() {
    this.router.navigate(['app/orders'], {
      queryParams: {
        order: this.order._id 
      }
    });
  }

  async startConversation() {

    this.newConversation = {
      orderId: this.order._id,
      recipientId: this.order.clientRecord._id
    };

    console.log(this.newConversation);
    console.log(this.order);

    this.createConversation();
  }

  async createConversation () {
    this.isLoading.set(true);
    this.chatService.createConversation(this.newConversation).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          console.log(response.data);
          this.isLoading.set(false);
          this.router.navigate([`chat/`, response.data._id]);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    })
  }
}
