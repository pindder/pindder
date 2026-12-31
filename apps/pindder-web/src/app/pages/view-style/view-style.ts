import { Component, OnInit, Input, inject, ChangeDetectorRef, signal } from '@angular/core';
import { IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, 
  IonContent, IonButton, IonIcon, IonAlert, ViewWillEnter, IonInput, 
  IonTextarea, IonSelect, IonList, IonSelectOption, IonItem, IonActionSheet, 
  IonToggle, ModalController, ToastController, IonLabel, IonNote, IonSpinner, 
  IonRefresherContent, IonRefresher, RefresherCustomEvent 
} from '@ionic/angular';
import { AppButton, Quote } from '@pindder/shared-ui';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { AccountTypes, DataTypes, DeliveryMethods, DesignTypes, IColors, IDesign, IOrder, IProfile, IQuote, IResponse, OrderStatus, PaymentMethods, Sizes } from '@pindder/contracts';
import { forkJoin } from 'rxjs';
import { Camera } from '@capacitor/camera';
import { FormsModule } from '@angular/forms';
import { AppService } from '../../services/app.service';
import { addIcons } from 'ionicons';
import { addOutline, chevronForwardOutline, ellipse, saveOutline } from 'ionicons/icons';
import { DesignService } from '../../services/design.service';
import { UploadStyle } from '../upload-style/upload-style';
import GLightbox from 'glightbox';
import { OrderService } from '../../services/order.service';
import { getDateInDays } from '../../utilities/helpers';

type GLightboxInstance = ReturnType<typeof GLightbox>;

addIcons({
  'chevron-forward-outline': chevronForwardOutline,
  'add-outline': addOutline,
  'ellipse': ellipse,
  'save-outline': saveOutline
});

@Component({
  selector: 'app-view-style',
  imports: [
    IonRefresher, IonRefresherContent, IonSpinner, IonToggle, IonActionSheet, 
    IonList, IonTextarea, IonInput, IonAlert, IonIcon, IonButton,
    IonHeader, IonToolbar, IonButtons, IonBackButton,
    IonTitle, IonContent, IonSelect, IonSelectOption, FormsModule, IonItem,
    IonTitle, IonContent, IonSelect, IonSelectOption, FormsModule, IonLabel, 
    IonNote, AppButton
  ],
  templateUrl: './view-style.html',
  styleUrl: './view-style.css',
})
export class ViewStyle implements ViewWillEnter, OnInit{
  @Input() design!: IDesign;
  @Input() dataType!: string;

  private lightbox?: GLightboxInstance;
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
  uploadedImageUrls: string[] = [];
  selectedColors: IColors[] = [];
  availableColors: IColors[] = [];
  isUploading = false;
  isActionSheetOpen = signal<boolean>(false);
  modalContent = signal<string>("");
  actionSheetButtons = [
    {
      text: 'Upload Images',
      icon: 'cloud-upload-outline',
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
  quotation!: IQuote;

  dataTypes = Object.keys(DataTypes);
  accountTypes = AccountTypes;
  designTypes = Object.keys(DesignTypes);
  sizes = Object.keys(Sizes);
  isLoading = false;
  profile!: IProfile;
  accountType = AccountTypes;

  ionViewWillEnter(): void {
    this.fetchColors();
    const style_id = this.ar.snapshot.paramMap.get('id');

    if(!this.design) {
      if(style_id) {
        this.style_id.set(style_id);
      } else {
        this.style_id.set(this.ar.snapshot.queryParamMap.get('style') || '');
      }
    }
    

    // if design is passed as prop to component don't call api
    if(this.design) {
      this.uploadedImageUrls = this.design.images;
      this.cdr.markForCheck();
    } else {
      this.fetchDesign(); // call design from api when not passed as prop
    }
  }

  async ngOnInit() {
    this.profile = await this.appService.getProfile();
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
      component: UploadStyle,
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
    console.log(this.design.images[index]);
    this.openGallery(this.design.images, index);
  }

  openGallery(urls: string[], startIndex = 0): void {
    this.lightbox?.destroy();

    const elements = urls.map((href) => ({
      href,
      type: 'image' as const,
    }));

    this.lightbox = GLightbox({
      elements: elements as never,
      touchNavigation: true,
      loop: false,
      zoomable: true,
    });

    this.lightbox.openAt(startIndex);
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
      next: (res) => {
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
      // const colour = this.availableColors.find(c => c._id === color._id);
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
    const order: IOrder = {
      client: this.quotation.client,
      paymentMethod: PaymentMethods.ONLINE,
      status: OrderStatus.PENDING,
      styles: [
        {
          ...this.design, 
          selections: [], 
          specifications: [], 
          selectedColors: this.design.colors,
          amount: this.design.unit ? Number(this.quotation.amount) * this.design.unit : Number(this.quotation.amount), 
          quantity: this.design.unit ?? 1
        }
      ],
      note: this.quotation.note,
      totalItems: this.design.unit ?? 1,
      totalAmount: this.design.unit ? Number(this.quotation.amount) * this.design.unit : Number(this.quotation.amount),
      deliveryMethod: DeliveryMethods.PICKUP,
      tailor: this.design.tailor,
      paid: false,
      dueDate: '',
    }

    if(this.quotation.estimatedProductionDays) {
      this.quotation.dueDate = getDateInDays(Number(this.quotation.estimatedProductionDays));
    }
    
    this.orderService.createOrder(order).subscribe({
      next: (response: IResponse<any>) => {
        console.log(response.data);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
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

      if(galleryPhotos.photos.length + this.uploadedImageUrls.length > 5) {
        this.presentToast('You can upload a maximun of 5 images', 'primary', 'top');
        return;
      }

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
    this.designService.removeDesignImage(this.design._id!, this.uploadedImageUrls[index]).subscribe({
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
}
