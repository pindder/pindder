import { ChangeDetectorRef, Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CatalogService } from '../../services/catalog.service';
import { countries, DeliveryMethods, DesignTypes, IColors, IDesign, IOrder, IResponse, IUser, OrderStatus } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { IonButton, IonContent, IonIcon, IonHeader, IonCardContent, IonGrid, IonRow, IonCol, IonToolbar, IonTitle, IonCardTitle, IonCard, IonBadge, IonCardHeader, IonCardSubtitle, IonButtons, IonModal, ToastController, AlertController, ModalController, IonRouterLinkWithHref } from '@ionic/angular';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { AddMeasurement, AppButton, StyleUpload } from '@pindder/shared-ui';
// import { NewStyle } from '../new-style/new-style';
import { TokenService } from '../../services/token.service';
import { AppService } from '../../services/app.service';
import { DesignService } from '../../services/design.service';
import { forkJoin } from 'rxjs';
import { Carts } from '../carts/carts';
import { OrderService } from '../../services/order.service';
import { CartItemSelection } from '../cart-item-selection/cart-item-selection';
import { Visitor } from '../../components/visitor/visitor';
import { Browser } from '@capacitor/browser';

@Component({
  selector: 'app-catalogs',
  imports: [
    IonCardSubtitle, IonHeader, IonContent, IonButton, IonIcon, RouterLink,
    IonCardContent, IonGrid, IonRow, IonCol, IonToolbar, IonTitle, IonCardTitle, IonCard,
    IonBadge, IonCardHeader, IonCard, CommonModule, AppButton, IonButtons, TitleCasePipe,
    StyleUpload,
    IonModal, AddMeasurement,
    Carts,
    IonRouterLinkWithHref
],
  templateUrl: './catalogs.html',
  styleUrl: './catalogs.scss',
})
export class Catalogs implements OnInit{
  @ViewChild('modal') modal!: IonModal;

  private ar = inject(ActivatedRoute);
  // private modalCtrl = inject(ModalController);
  private orderService = inject(OrderService);
  private catalogService = inject(CatalogService);
  private tokenService = inject(TokenService); 
  private designService = inject(DesignService);
  private appService = inject(AppService);
  private cdr = inject(ChangeDetectorRef);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);
  private modalCtrl = inject(ModalController);

  styles = signal<IDesign[]>([]);
  catalog_id = signal<string>('');
  totalCartItems = 0;
  isAuthenticated!: boolean;
  catalog: any;
  showUploadPage = false;
  viewCart = false;
  isLoading = false;

  designType = DesignTypes;
  design!: IDesign;
  newUser!: IUser;
  designTypes: string[] = [];
  sizes: string[] = [];
  selectedColors: IColors[] = [];
  availableColors: IColors[] = [];
  measurementList: any[] = [];
  order_id!: string;
  order!: IOrder;

  countries = countries;
  cart: IDesign[] = [];
  visitor!: IUser;

  uploadedImageUrls: string[] = [];
  isUploading = false;
  generatePaymentLink = false;
  isGeneratingPaymentLink = false;
  paymentLink!: string;

  async ngOnInit() {
    this.isAuthenticated = await this.tokenService.isAuthenticated()  
    this.fetchCatalogs();
    this.fetchColors();

    Object.keys(DesignTypes).forEach((v) => {
      this.designTypes.push(v);
    });

    this.design = {
      name: "",
      description: "",
      amount: 0,
      category: "",
      type: "",
      specifications: [],
      images: [],
      colors: [],
      selectedColors: [],
      selections: [],
      percentageDiscount: [],
      offer: [],
      appliedDiscount: null,
      catalogDisplay: false 
    }

    this.visitor = {
      fullname: '',
      countryCode: countries[38].code,
      email: '',
      gender: '',
      tel: ''
    };

    this.order = {
      totalAmount: 0,
      dueDate: '',
      measurements: [],
      totalItems: 0,
      status: OrderStatus.PENDING,
      paymentMethod: '',
      deliveryMethod: DeliveryMethods.PICKUP,
      paid: false,
      styles: [],
      client: null
    };

    if(!this.isAuthenticated){
      this.newUser = {
        fullname: '',
        email: '',
        countryCode: countries[38].code,
        tel: '',
        gender: ''
      };
      this.design.unit = 1;
    }
  }

  async loadCart() {    
    const catalogName = this.catalog.name
    this.cart = await this.appService.idxDB.getAllFromIndex('cart', 'by-catalog', catalogName);
    const visitors_count = await this.appService.idxDB.count('visitor');
    if(visitors_count > 0) {
      const keys = await this.appService.idxDB.getAllKeys('visitor');
      this.visitor = await this.appService.idxDB.getFromIndex('visitor', 'by-email', keys[0]);
      this.newUser = this.visitor;
    } else {
      this.openVisitorModal();
    };
    this.totalCartItems = await this.appService.idxDB.countFromIndex('cart', 'by-catalog', catalogName);
    
    this.cdr.markForCheck();
  }

  fetchCatalogs() {
    this.catalog_id.set(this.ar.snapshot.paramMap.get('id') ?? '');

    if(!this.catalog_id()) {
      console.log('catalog_id is empty:', this.catalog_id());
      return;
    }

    this.catalogService.fetchTailorCatalogs(this.catalog_id()).subscribe({
      next: async (response: IResponse<any[]>) => {
        if(response.data) {
          this.styles.set(response.data); 
          this.catalog = response.brandInfo;
          await this.loadCart();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  async openVisitorModal() {
    const modal = await this.modalCtrl.create({
      component: Visitor,
      componentProps: {
        userObject: this.visitor
      }
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();

    if(data) {
      console.log(data);
      await this.appService.idxDB.put('visitor', data);
      this.visitor = data;
      this.presentToast(`Welcome, ${data.fullname} to pindder!`, 'primary', 'top');
      this.cdr.markForCheck();
    }
  }

  openCart() {
    this.viewCart = !this.viewCart;
  }

  hideCart() {
    this.viewCart = !this.viewCart;
    this.cdr.markForCheck();
  }

  fetchColors() {
    this.appService.fetchColors().subscribe({
      next: (res: IResponse<IColors[]>) => {
        this.availableColors = res.data || [];
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  async openAddMeasurementModal() {
    this.modal.isOpen = true;
  }

  async openNewStyleModal() {
    this.showUploadPage = !this.showUploadPage;
  }

  async selectAndUploadMultipleImages(event: Blob[]) {
    try {
      this.isUploading = true;
      this.cdr.markForCheck();

      const blobs = event;

      // 3. Upload all blobs concurrently to Cloudinary
      const uploadObservables = await blobs.map((blob: Blob) =>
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

  async viewDesign(design: IDesign) {
    const modal = await this.modalCtrl.create({
      component: CartItemSelection,
      componentProps: {
        catalog: this.catalog,
        design: design,
      },
      breakpoints: [0, 0.75, 0.85],
      initialBreakpoint: 0.75,
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();
      
    if(data) {
      this.loadCart();
    }
    
    this.cdr.markForCheck();
  }

  async submit() {
    this.design.images = this.uploadedImageUrls;
    this.design.brand = this.catalog._id;
    this.design.tailor = this.catalog.admin._id;

    if(this.design.type === DesignTypes.BESPOKE) {
      this.design.colors = this.selectedColors;
      this.design.specifications = [];
    } else {
      this.design.colors = [];
    }

    // console.log(this.design);
    // console.log(this.newUser);
    // console.log(this.measurementList);

    if(await this.appService.idxDB.countFromIndex('visitor', 'by-email', this.newUser.email) == 0) {
      await this.appService.idxDB.put('visitor', this.newUser);
    }

    this.designService.createUserStyle(
      this.newUser, 
      this.design, 
      this.measurementList.length > 0 ? this.measurementList[0] : null
    ).subscribe({
      next: (response: any) => {
        this.showUploadPage = !this.showUploadPage;
        this.presentToast(response.msg, 'primary', 'top');
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.message, 'danger', 'top');
      }
    });
  }

  submitMeasurement($event: any) {
    // console.log($event);
    this.measurementList.push($event);
    this.modal.isOpen = false;
    this.cdr.markForCheck();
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

    this.isLoading = false;
    await toast.present();
  }

  async removeItemFromCart(design_id: string) {
    const catalogName = this.catalog.name;
    
    await this.appService.idxDB.delete('cart', design_id);
    this.cart = await this.appService.idxDB.getAllFromIndex('cart', 'by-catalog', catalogName);
    this.totalCartItems = await this.appService.idxDB.countFromIndex('cart', 'by-catalog', catalogName);
    this.cdr.markForCheck();
  }

  async clearItemsInCart() {
    await this.appService.idxDB.clear('cart');
    this.presentToast('Your cart has been emptied!', 'danger', 'top');
  }

  placeOrder() {
    this.order.totalAmount = 0;
    this.order.totalItems = 0;

    this.order.tailor = this.catalog.admin._id;
    this.order.styles = this.cart;
    
    for(const item of this.order.styles) {
      if(item.amount === null) {
        return;
      }

      if(item.type === DesignTypes.BESPOKE) {
        if(!item.quantity || item.quantity < 1) {
          this.presentToast(`Please click the ${item.name} style to specify quantity and color`, 'danger', 'bottom');
          return;
        }
        this.order.totalItems += item.quantity;
      } else if(item.type === DesignTypes.READYMADE) {
        if(item.selections.length == 0) {
          this.presentToast(`Please click the ${item.name} style to specify quantity and colors`, 'danger', 'bottom');
          return;  
        }
        for(const spec of item.specifications) {
          this.order.totalItems += spec.quantity;
        }
      }
    }
    
    this.orderService.createUserOrder(
      this.visitor ?? this.newUser, 
      this.order, 
      this.measurementList.length > 0 ? this.measurementList[0] : null
    ).subscribe({
      next: (response: IResponse<IOrder>) => {
        
        this.presentToast(response.msg, 'primary', 'top');
        if(this.generatePaymentLink) {
          this.flwCheckout(response.data?._id);
        }
        this.modalCtrl.dismiss();
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.message, 'danger', 'top');
      }
    });
  }

  checkout() {
    this.generatePaymentLink = true;
    this.placeOrder();
  }

  async flwCheckout(order_id?: string) {
    this.isGeneratingPaymentLink = true;
    const res: any = await this.appService.flwCheckout(order_id ?? this.order_id);

    // console.log(res);
    if (res && res.data.link) {
      this.paymentLink = res.data.link;
      this.isGeneratingPaymentLink = false;
      this.generatePaymentLink = false;
      this.cdr.markForCheck()
      Browser.open({
        url: res.data.link,
        presentationStyle: 'fullscreen',
      });
    } else {
      this.isGeneratingPaymentLink = false;
      this.cdr.markForCheck()
    }
  }

  async presentRemoveCartItemConfirmationAlert(design: IDesign) {
    const alert = await this.alertCtrl.create({
      header: `Confirm Action`,
      message: `Are you sure you want to remove ${design.name} from your cart?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Proceed',
          role: 'confirm',
          handler: () => {
            this.removeItemFromCart(design._id!);
          }
        }
      ]
    });

    await alert.present();
  }

  async presentClearCartConfirmationAlert() {
    const alert = await this.alertCtrl.create({
      header: `Confirm Action`,
      message: `Are you sure you want to empty your cart?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Proceed',
          role: 'confirm',
          handler: () => {
            this.clearItemsInCart();
          }
        }
      ]
    });

    await alert.present();
  }
}
