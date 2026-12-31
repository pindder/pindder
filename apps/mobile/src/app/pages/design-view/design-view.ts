import { ChangeDetectorRef, Component, inject, Input, OnInit, signal } from '@angular/core';
import { IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonButton, 
  IonIcon, IonAlert, ViewWillEnter, IonInput, IonTextarea, IonSelect, IonList, IonSelectOption, 
  IonItem, IonActionSheet, IonToggle, ModalController, ToastController, IonLabel, IonNote, 
  IonSpinner, IonRefresherContent, IonRefresher, RefresherCustomEvent, IonAvatar } from '@ionic/angular';
import { DesignService } from '../../services/design.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { AccountTypes, DataTypes, DeliveryMethods, DesignTypes, IColors, IDesign, IOrder, IQuote, IResponse, OrderStatus, PaymentMethods, Sizes } from '@pindder/contracts';
import { forkJoin } from 'rxjs';
import { Camera } from '@capacitor/camera';
import { FormsModule } from '@angular/forms';
import { AppService } from '../../services/app.service';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { Specification } from '../../components/specification/specification';
import { addIcons } from 'ionicons';
import { addOutline, cameraOutline, chevronForwardOutline, ellipse, saveOutline } from 'ionicons/icons';
import { Discount, Quote } from '@pindder/shared-ui';
import { getDateInDays } from '../../utilities/helpers';
import { OrderService } from '../../services/order.service';

addIcons({
  'chevron-forward-outline': chevronForwardOutline,
  'add-outline': addOutline,
  'ellipse': ellipse,
  'save-outline': saveOutline,
  'camera-outline': cameraOutline
});

@Component({
  imports: [IonAvatar, 
    IonRefresher, IonRefresherContent, IonSpinner, IonToggle, 
    IonActionSheet, IonList, IonTextarea, IonInput, IonAlert, IonIcon, IonButton,
    IonHeader, IonToolbar, IonButtons, IonBackButton,
    IonTitle, IonContent, IonSelect, IonSelectOption, FormsModule, IonItem,
    IonTitle, IonContent, IonSelect, IonSelectOption, FormsModule, PrimaryButton, IonLabel, IonNote],
  templateUrl: './design-view.html',
  styleUrl: './design-view.css',
})
export class DesignView implements ViewWillEnter, OnInit{
  @Input() design!: IDesign;
  @Input() dataType!: string;

  private designService = inject(DesignService);
  private orderService = inject(OrderService);
  private ar = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private appService = inject(AppService);
  private router = inject(Router);
  private modalCtrl = inject(ModalController);
  private toastController = inject(ToastController);

  style_id = signal<string>("");
  designType = DesignTypes;
  quotation!: IQuote;
  uploadedImageUrls: string[] = [];
  selectedColors: IColors[] = [];
  availableColors: IColors[] = [];
  isUploading = false;
  isActionSheetOpen = signal<boolean>(false);
  modalContent = signal<string>("");
  actionSheetButtons = [
    {
      text: 'Add Images',
      icon: 'camera-outline',
      disabled:  this.uploadedImageUrls.length === 4,
      handler: () => {
        this.selectAndUploadMultipleImages();
      },
    },
    {
      text: 'New Order',
      icon: 'bag-add-outline',
      handler: () => {
        this.router.navigate(['app/orders'], {
          queryParams: {
            style: this.style_id()
          }
        })
      },
    },
  ];

  dataTypes = Object.keys(DataTypes);
  designTypes = Object.keys(DesignTypes);
  sizes = Object.keys(Sizes);
  isLoading = true;
  accountType = AccountTypes;

  ionViewWillEnter(): void {
    return;
  }

  ngOnInit(): void {
    this.fetchColors();
    if(!this.design) {
      const style_id = this.ar.snapshot.paramMap.get('id');

      if(style_id) {
        this.style_id.set(style_id);
      } else {
        this.style_id.set(this.ar.snapshot.queryParamMap.get('style') || '');
      }
    }

    // if design is passed as prop to component don't call api
    if(this.design) {
      this.uploadedImageUrls = this.design.images;
      this.isLoading = false;
      this.cdr.markForCheck();
    } else {
      this.fetchDesign(); // call design from api when not passed as prop
    }
  }

  initQuote(design_id: string, client_id: string, tailor_id: string, note?: string) {
    this.quotation = {
      amount: '',
      client: client_id,
      design: design_id,
      tailor: tailor_id,
      initiator: this.accountType.TAILOR,
      estimatedDeliveryDays: 0,
      estimatedProductionDays: 0,
      note: note,
      satisfiedParties: 1
    }
  }

  async openSpecificationModal() {
    const modal = await this.modalCtrl.create({
      component: Specification,
      componentProps: {
        specifications: this.design.specifications,
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      this.design.specifications = data;
    }
  }

  async openDiscountModal() {
    const modal = await this.modalCtrl.create({
      component: Discount,
      componentProps: {
        discounts: this.design.percentageDiscount,
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      this.design.percentageDiscount = data;
      this.cdr.markForCheck();
    }

    console.log(this.design);
  }

  fetchColors() {
    this.appService.fetchColors().subscribe({
      next: (res: IResponse<IColors[]>) => {
        this.availableColors = res.data || [];
        // console.log(this.availableColors);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.message, 'danger', 'top');
      }
    });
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

  async openImage(index: number) {
    this.appService.openGallery(this.design.images, index);
  }

  isColorSelected(code: string): boolean {
    return this.selectedColors.some((c) => c.code === code);
  }

  toggleColor(color: IColors): void {
    const index = this.selectedColors.findIndex((c) => c.name === color.name);
    if (index > -1) {
      this.selectedColors.splice(index, 1);
    } else {
      this.selectedColors.push(color);
    }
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

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchDesign(event);
  }

  fetchDesign(refresher?: RefresherCustomEvent) {
    this.isLoading = true;
    this.designService.fetchDesign(this.style_id()).subscribe({
      next: (res: IResponse<IDesign>) => {
        if(res.data) {
          this.design = res.data;
        
          this.selectedColors = res.data.colors;
          this.uploadedImageUrls = res.data.images;
          
          if(res.data.owner === this.accountType.USER && res.data._id) {
            this.initQuote(res.data._id, res.data.client?._id, res.data.tailor?._id, res.data.note);
          }
        }
        
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
      }
    })

    if(refresher) {
      refresher.target.complete()
    }
  }

  async openActionSheet() {
    this.isActionSheetOpen.set(true);
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
  }

  submit() {
    this.isLoading = true;
    this.design.colors = [];

    this.selectedColors.forEach((color: IColors) => {
      // const colour = this.availableColors.find((c: IColors) => c._id === color._id);
      if(color) {
        this.design.colors.push(color);
      }
    });

    this.design.images = this.uploadedImageUrls;

    this.designService.updateDesign(this.design._id!, this.design).subscribe({
      next: (res: IResponse<any>) => {
        this.design = res.data;
        this.isLoading = false;
        this.cdr.markForCheck();
        this.presentToast(res.msg, 'primary', 'top');
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading = false;
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.cdr.markForCheck();
      }
    });
  }

  async selectAndUploadMultipleImages() {
    try {
      // 1. Pick photos from gallery (Capacitor Camera allows multiple on web/mobile)
      const galleryPhotos = await Camera.pickImages({
        quality: 90,
        limit: (5 - this.uploadedImageUrls.length), // Set max images user can pick at once
      });

      if (!galleryPhotos.photos.length) return;

      this.isUploading = true;

      // 2. Convert each webPath to a Blob
      const blobPromises = galleryPhotos.photos.map(async (photo) => {
        const response = await fetch(photo.webPath);
        return await response.blob();
      });

      const blobs = await Promise.all(blobPromises);

      // 3. Upload all blobs concurrently to Cloudinary
      const uploadObservables = blobs.map((blob: any) =>
        this.designService.uploadImageToCloudinary(blob)
      );

      forkJoin(uploadObservables).subscribe({
        next: (responses: any[]) => {
          const newUrls = responses.map((res) => res.secure_url);
          this.uploadedImageUrls = [...this.uploadedImageUrls, ...newUrls];
          this.isUploading = false;
          //console.log(this.uploadedImageUrls);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Cloudinary multi-upload failed:', err);
          this.isUploading = false;
        },
      });
    } catch (error) {
      console.error('Photo selection cancelled or error:', error);
      this.isUploading = false;
    }
  }

  removeImage(index: number) {
    if(!this.design._id) {
      return;
    }

    this.designService.removeDesignImage(this.design._id, this.uploadedImageUrls[index])
    .subscribe({
      next: (response: IResponse<any>) => {
        if(response.statusCode === 200){
          this.uploadedImageUrls.splice(index, 1);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  async launchQuotationModal() {
    const modal = await this.modalCtrl.create({
      component: Quote,
      componentProps: {
        quote: this.quotation
      }
    })

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      this.quotation = data;
      this.createOrder();
    }
  }

  createOrder() {
    this.isLoading = true;
    const order: IOrder = {
      client: this.quotation.client,
      paymentMethod: PaymentMethods.ONLINE,
      status: OrderStatus.PENDING,
      styles: [
        {
          _id: this.design._id,
          client: this.quotation.client,
          tailor: this.quotation.tailor,
          colors: this.design.colors,
          selectedColors: this.design.colors,
          amount: this.design.unit ? Number(this.quotation.amount) * this.design.unit : Number(this.quotation.amount),
          quantity: this.design.unit ?? 1,
          name: this.design.name,
          images: this.design.images,
          description: this.design.description,
          type: this.design.type,
          note: this.design.note,
          owner: this.design.owner,
          estimatedDeliveryDays: this.quotation.estimatedDeliveryDays,
          estimatedProductionDays: this.quotation.estimatedProductionDays,
          selections: [],
          percentageDiscount: [],
          offer: [],
          appliedDiscount: null,
          category: '',
          specifications: [],
          catalogDisplay: false
        }
      ],
      note: this.quotation.note,
      quote: this.quotation,
      totalItems: this.design.unit ?? 1,
      totalAmount: this.design.unit ? Number(this.quotation.amount) * this.design.unit : Number(this.quotation.amount),
      deliveryMethod: DeliveryMethods.PICKUP,
      tailor: this.quotation.tailor,
      paid: false,
      dueDate: getDateInDays(Number(this.quotation.estimatedProductionDays)),
    }

    if(this.quotation.estimatedProductionDays) {
      this.quotation.dueDate = getDateInDays(Number(this.quotation.estimatedProductionDays));
    }
    
    // console.log(order);

    this.orderService.createOrder(order).subscribe({
      next: (response: IResponse<any>) => {
        console.log(response.data);
        this.presentToast(response.data.msg, 'primary', 'top');
        this.isLoading = false;
        this.cdr.markForCheck();
        this.router.navigate(['app/orders', response.data._id]);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }
}
