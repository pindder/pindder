import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, EventEmitter, inject, Input, OnInit, Output, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataTypes, DesignTypes, IDesign, IOrder, IProfile, IQuote, IResponse, OrderStatus, PaymentMethods } from '@pindder/contracts';
import { AddMeasurement, Preview, Quotation } from '@pindder/shared-ui';
import { AppService } from '../../services/app.service';
import { AlertController, IonModal, ModalController, ToastController, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent } from '@ionic/angular';
import { OrderService } from '../../services/order.service';
import { Share } from '@capacitor/share';
import { Browser } from '@capacitor/browser';

@Component({
  selector: 'app-view-order',
  imports: [IonContent, IonTitle, IonBackButton, IonButtons, IonToolbar, IonHeader, Preview],
  templateUrl: './view-order.html',
  styleUrl: './view-order.css',
})
export class ViewOrder implements OnInit {
  @ViewChild('modal') modal!: IonModal;

  @Input() order!: IOrder | any;
  @Input() isPreview = false;
  @Output() action = new EventEmitter();

  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);
  private appService = inject(AppService);
  private router = inject(Router);
  private ar = inject(ActivatedRoute);

  isLoading = signal<boolean>(false);
  client_id!: string;
  orderStatuses = OrderStatus;
  orderStatus = Object.keys(OrderStatus);
  isModalOpen = false;

  selectedStyleIndex!: number;
  selectedStyle!: IDesign;
  profile!: IProfile;

  designTypes = DesignTypes;
  paymentMethod = PaymentMethods;

  isSharingSupported = signal<boolean>(false);
  isGeneratingPaymentLink = false;
  paymentLink!: string;

  async ngOnInit() {
    this.profile = await this.appService.getProfile();

    if(!this.profile) {
      return;
    }
    
    try {
      // Check if the current platform/browser supports sharing
      const result = await Share.canShare();
      this.isSharingSupported.set(result.value);
    } catch (error) {
      console.error('Error checking share capability:', error);
      this.isSharingSupported.set(false);
    }
  }

  initPayment() {
    this.flwCheckout();
  }

  async createCheckoutSession() {
    const res: any = await this.appService.stripeCheckoutSession(DataTypes.ORDER, this.order._id);

    // console.log(res);
    if (res && res.url) {
      Browser.open({
        url: res.data.link,
        presentationStyle: 'popover',
        windowName: 'Checkout'
      });
    }
  }

  // async flwCheckout() {
  //   const res: any = await this.appService.flwCheckout(this.order._id);

  //   // console.log(res);
  //   if (res) {
  //     Browser.open({
  //       url: res.data.link ?? res,
  //       presentationStyle: 'fullscreen',
  //       windowName: 'Checkout'
  //     });
  //   }
  // }

  async flwCheckout() {
    this.isGeneratingPaymentLink = true;
    const res: any = await this.appService.flwCheckout(this.order._id);

    // console.log(res);
    if (res && res.data.link) {
      this.paymentLink = res.data.link;
      this.isGeneratingPaymentLink = false;
      this.modal.present();
      this.cdr.markForCheck()
      return true;
    } else {
      this.isGeneratingPaymentLink = false;
      this.cdr.markForCheck()
      return false;
    }
  }

  ionViewWillEnter(): void {
    this.client_id = this.ar.snapshot.paramMap.get('id')!;
    this.fetchOrder();
  }

  fetchOrder() {
    this.orderService.fetchOrder(this.client_id).subscribe({
      next: (res: IResponse<IOrder>) => {
        if(res.data) this.order = res.data;
        // console.log(this.order);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  async sharePaymentLink() {
    if (!this.isSharingSupported()) return;
    if(!this.paymentLink) await this.flwCheckout();

    try {
      await Share.share({
        title: 'Pindder: Order Payment!',
        text: 'Hey, kindly complete your payment through the link.',
        url: `${this.paymentLink}`, // The link you want to share
        dialogTitle: 'Pindder payment', // Android only title for the popup
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  viewDesignDetails(design?: IDesign) {
    return;
  }

  async copyPaymentLinkToClipboard() {
    if(!this.paymentLink) await this.flwCheckout();

    try {
      await navigator.clipboard.writeText(this.paymentLink);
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
      header: `Delete Order`,
      message: `Are you sure you want to delete this ${DataTypes.ORDER}?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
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
      component: AddMeasurement,
      componentProps: {
        client_id: this.order.client?._id,
        client_gender: this.order.client?.gender
      }
    });

    await modal.present();
  }

  async viewStyleDetail(style: IDesign) {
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

  updateOrderStatus($event: string) {
    console.log($event);
    this.orderService.updateOrderStatus(this.order._id, $event).subscribe({
      next: (response: IResponse<any>) => {
        console.log(response);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.cdr.markForCheck();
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
}
