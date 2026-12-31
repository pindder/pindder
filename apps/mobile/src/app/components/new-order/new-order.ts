import { ChangeDetectorRef, Component, inject, Input, OnDestroy, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonItem, IonList, ViewWillEnter, IonLabel, ToastController, IonHeader, IonToolbar, IonTitle, IonButtons, IonIcon, ModalController, IonDatetime, IonActionSheet, IonItemOption, IonItemOptions, IonItemSliding, IonTextarea, IonNote, IonModal, IonSelect, IonSelectOption, IonItemGroup, IonItemDivider, IonAvatar, IonText } from "@ionic/angular";
import { DataTypes, DeliveryMethods, DesignTypes, IClient, IColors, IDesign, IOrder, IResponse, ISpecification, PaymentMethods } from '@pindder/contracts';
import { OrderStatus } from '@pindder/contracts';
import { NewClient } from '../new-client/new-client';
import { ClientSelection } from '../client-selection/client-selection';
import { NewDesign } from '../new-design/new-design';
import { DesignSelection } from '../design-selection/design-selection';
import { ActivatedRoute, Router } from '@angular/router';
import { EmptyState } from '../empty-state/empty-state';
import { DesignView } from '../../pages/design-view/design-view';
import { Measurement } from '../measurement/measurement';
import { CloudinaryModule } from '@cloudinary/ng';
import { OrderService } from '../../services/order.service';
import { HttpErrorResponse } from '@angular/common/http';
import { PrimaryButton } from '../primary-button/primary-button';
import { OrderView } from '../../pages/order-view/order-view';
import { addIcons } from 'ionicons';
import { ellipse, gridOutline, bagHandleOutline, peopleOutline, colorPaletteOutline, personOutline, calendarNumberOutline, checkmarkCircleOutline, closeCircleOutline, shareSocialOutline, copyOutline, arrowBackOutline, saveOutline, chevronForwardOutline, addOutline, chevronBackOutline } from 'ionicons/icons';

addIcons({
  'ellipse': ellipse,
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
  'save-outline': saveOutline,
  'chevron-forward-outline': chevronForwardOutline,
  'add-outline': addOutline,
  'chevron-back-outline': chevronBackOutline
});

@Component({
  selector: 'app-new-order',
  imports: [IonAvatar, IonItemDivider,
    IonModal,
    IonNote, IonTextarea,
    IonItemOptions,
    IonItemOption,
    IonActionSheet,
    IonDatetime,
    IonLabel,
    IonContent,
    IonList,
    IonItem,
    IonButton,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonIcon,
    IonTitle,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonIcon,
    FormsModule,
    IonItemSliding,
    EmptyState,
    CloudinaryModule, IonNote,
    PrimaryButton,
    IonSelect, IonSelectOption,
    OrderView,
    IonItemGroup,
    IonItemDivider, IonText],
  templateUrl: './new-order.html',
  styleUrl: './new-order.css',
})
export class NewOrder implements ViewWillEnter, OnDestroy{
  @Input() client?: IClient;
  @Input() design?: IDesign;
  @Input() existingOrder!: IOrder;
  @ViewChild('modal') modalSheet!: IonModal;

  private cdr = inject(ChangeDetectorRef);
  private toastCtrl = inject(ToastController);
  private modalCtrl = inject(ModalController);
  private router = inject(Router);
  private ar = inject(ActivatedRoute);
  private orderService = inject(OrderService);
  
  presentingElement!: HTMLElement | null;
  selectedStyleIndex!: number;
  selectedStyle!: IDesign;

  order: IOrder = {
    totalAmount: 0,
    dueDate: '',
    measurements: [],
    totalItems: 0,
    status: OrderStatus.PENDING,
    paymentMethod: '',
    deliveryMethod: DeliveryMethods.PICKUP,
    paid: false,
    styles: [],
    client: this.client?._id ?? null,
  };
  clients: IClient[] = [];
  designs: IDesign[] = [];
  completeOrder!: IOrder;

  isClientActionSheetOpen = signal<boolean>(false);
  isDesignActionSheetOpen = signal<boolean>(false);

  /** Client Action Sheet Buttons */
  clientActionSheetButtons = [
    {
      text: 'New Client',
      icon: 'add-outline',
      handler: () => {
        this.openNewClientModal();
      },
    },
    {
      text: 'Existing Client',
      icon: 'search-outline',
      handler: () => {
        this.openSelectClientModal();
      },
    },
  ];

  /** Design Action Sheet Buttons */
  designActionSheetButtons = [
    {
      text: 'New Style',
      icon: 'add-outline',
      handler: () => {
        this.openNewDesignModal();
      },
    },
    {
      text: 'Existing Style',
      icon: 'search-outline',
      handler: () => {
        this.openSelectDesignModal();
      },
    },
  ];

  deliveryMethods = Object.keys(DeliveryMethods);
  deliveryMethod = DeliveryMethods;
  designTypes = DesignTypes;
  paymentMethods = Object.keys(PaymentMethods);
  paymentMethod = PaymentMethods;

  isPreview = false;

  ionViewWillEnter(): void {
    // console.log(this.client);
    // console.log(this.design);
    if(this.client) {
      this.order.clientRecord = this.client;
      this.order.client = this.order.clientRecord._id!;
    } else if(this.design) {
      this.isNotDuplicate(this.design);
      this.order.styles.push(this.design);
      this.initStyle(this.design);
    }
    
    if(this.existingOrder) {
      console.log(this.existingOrder);
      this.order = this.existingOrder;
    }

    // console.log(this.client);
    // console.log(this.order);

    // if(this.order.styles.length > 0) {
    //   this.order.styles.forEach((style) => {
    //     if(style.quantity && style.quantity > 0 && style.type === DesignTypes.BESPOKE) {
    //       this.order.totalAmount = this.order.totalAmount + style.amount!;
    //     } else {
    //       style.selections = [];
    //       style.selectedColors = [];
    //       style.specifications.forEach((spec: ISpecification) => {
    //         spec.quantity = 0;
    //       });
    //     }
    //   });
    // }
    this.cdr.markForCheck();
  }

  isNotDuplicate(design: IDesign) {
    if(this.order.styles.length === 0) {
      return true;
    }

    const duplicate = this.order.styles.find(d => d._id === design._id);

    if(duplicate) {
      this.presentToast('The selected style has already been added to this order.', 'danger', 'bottom');
      console.log(this.order);
      
      return false;
    };

    return true;
  }

  initStyle(design: IDesign) {
    // find index of design in order styles 
    const designIndex = this.order.styles.indexOf(design);
    console.log(designIndex);

    if(design.type === DesignTypes.BESPOKE) {
      this.order.styles[designIndex].selectedColors = [];
      this.order.styles[designIndex].quantity = 1;
      // this.order.styles[designIndex].selectedColors = this.order.styles[designIndex].colors;
      this.order.totalAmount = this.order.totalAmount + design.amount!;
    } else {
      design.selections = [];
      design.selectedColors = [];
      design.specifications.forEach((spec: ISpecification) => {
        spec.quantity = 0;
      });
    }

    // if(this.order.styles.length > 0) {
    //   this.order.styles.forEach((style) => {
    //     if(style.type === DesignTypes.BESPOKE) {
    //       style.quantity = 1;
    //       this.order.totalAmount = this.order.totalAmount + style.amount!;
    //     } else if(style.type === DesignTypes.READYMADE) {
    //       style.selections = [];
    //       style.selectedColors = [];
    //       style.specifications.forEach((spec: ISpecification) => {
    //         spec.quantity = 0;
    //       });
    //     }
    //   });
    // }
    console.log(this.order);
  }

  async openClientActionSheet() {
    this.isClientActionSheetOpen.set(true);
  }

  async openDesignActionSheet() {
    this.isDesignActionSheetOpen.set(true);
  }

  async openNewClientModal() {
    const modal = await this.modalCtrl.create({
      component: NewClient, // Standalone modal component for searching clients
      componentProps: {
        origin: DataTypes.ORDER
      }
    });

    await modal.present();

    //Listen for the selected client payload when dismissed
    const { data, role } = await modal.onWillDismiss();
    if (role === 'selected' && data) {
      this.order.clientRecord = data;
      this.order.client = data._id ?? null;
      // console.log('Selected client for order:', this.selectedClient);
      this.cdr.markForCheck();
    }
  }

  async openSelectClientModal() {
    const modal = await this.modalCtrl.create({
      component: ClientSelection, // Standalone modal component for searching clients
    });

    await modal.present();

    //Listen for the selected client payload when dismissed
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.order.clientRecord = data;
      this.order.client = data._id ?? null;
      // console.log('Selected client for order:', this.selectedClient);
    }
    this.cdr.markForCheck();
  }

  async openNewDesignModal() { 
    const modal = await this.modalCtrl.create({
      component: NewDesign, // Standalone modal component for searching clients
      componentProps: {
        parentComponent: DataTypes.ORDER
      }
    });

    await modal.present();

    //Listen for the created design payload when dismissed
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.order.styles.push(data);
      this.initStyle(data);

      // if(this.order.styles.length > 0) {
      //   this.order.styles.forEach((style) => {
      //     if(style.quantity && style.quantity > 0 && style.type === DesignTypes.BESPOKE) {
      //       style.quantity = 1;
      //       this.order.totalAmount = this.order.totalAmount + style.amount!;
      //     } else {
      //       style.selections = [];
      //       style.selectedColors = [];
      //       style.specifications.forEach((spec: ISpecification) => {
      //         spec.quantity = 0;
      //       });
      //     }
      //   });
      // }
    }

    this.cdr.markForCheck();
  }

  async openSelectDesignModal() { 
    const modal = await this.modalCtrl.create({
      component: DesignSelection, // Standalone modal component for searching clients
    });

    await modal.present();

    //Listen for the selected design payload when dismissed
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.order.styles.push(data);
      this.initStyle(data);

      // if(this.order.styles.length > 0) {
      //   this.order.styles.forEach((style) => {
      //     if(style.type === DesignTypes.BESPOKE) {
      //       style.quantity = 1;
      //       this.order.totalAmount = this.order.totalAmount + style.amount!;
      //     } else {
      //       style.selections = [];
      //       style.selectedColors = [];
      //       style.specifications.forEach((spec: ISpecification) => {
      //         spec.quantity = 0;
      //       });
      //     }
      //   });
      // }
    }

    this.cdr.markForCheck();
  }

  async viewDesignDetails(design: IDesign) {
    const modal = await this.modalCtrl.create({
      component: DesignView,
      canDismiss: true,
      componentProps: {
        design: design,
        dataType: DataTypes.ORDER
      }
    });

    await modal.present();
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

  onDateChange(event: CustomEvent) {
    console.log(event.detail.value);
  }

  dismissModal() {
    this.modalCtrl.dismiss(null, 'cancel');
    // this.ngOnDestroy();

    let paramKey!: string;
    
    if(this.client) {
      paramKey = 'client'
    } else if(this.design) {
      paramKey = 'style'
    } else {
      paramKey = 'order'
    }

    this.order.clientRecord = undefined;

    this.router.navigate([], {
      relativeTo: this.ar,
      queryParams: {
        [paramKey]: null // Setting to null or undefined removes it from the URL
      },
      queryParamsHandling: 'merge' // Merges with current params so other params remain
    });
  }

  removeSelectedClient() {
    this.order.clientRecord = undefined;
  }

  removeSelectedDesign(index: number) {
    this.order.styles?.splice(index, 1);
    this.cdr.markForCheck();
  }

  increaseQuantity() {
    if(!this.selectedStyle.quantity) {
      return;
    }

    this.selectedStyle.quantity++;
  }

  decreaseQuantity() {
    if(!this.selectedStyle.quantity) {
      return;
    }

    this.selectedStyle.quantity--;
  }

  incrementQuantity(specification: ISpecification) {
    this.selectedStyle.selections.push(specification);
    specification.quantity++;
    this.order.totalAmount += specification.amount;
    console.log(this.order);
    
    this.cdr.markForCheck();
  }

  decrementQuantity(specification: ISpecification) {
    if(specification.quantity === 0) {
      return;
    }

    this.selectedStyle.selections.pop();
    specification.quantity--;
    this.order.totalAmount -= specification.amount;
    console.log(this.order);

    this.cdr.markForCheck();
  }

  incrementQuantityBespoke() {
    if(this.selectedStyle.quantity == undefined || this.selectedStyle.amount === null) {
      console.log(this.selectedStyle.quantity);
      return;
    }

    this.selectedStyle.quantity++;
    this.order.totalAmount += this.selectedStyle.amount;
  }

  decrementQuantityBespoke() {
    if(!this.selectedStyle.quantity || this.selectedStyle.amount === null) {
      return;
    }
    this.selectedStyle.quantity--;
    this.order.totalAmount -= this.selectedStyle.amount;
  }

  async openMeasurementModal() {
    const modal = await this.modalCtrl.create({
      component: Measurement,
      canDismiss: true,
      handle: true,
      componentProps: {
        client_id: this.client
      }
    });

    await modal.present();
  }

  ngOnDestroy(): void {
    console.log('new-order component destroyed')
    let paramKey!: string;
    
    if(this.client) {
      paramKey = 'client'
    } else if(this.design) {
      paramKey = 'style'
    } else {
      paramKey = 'order'
    }

    this.router.navigate([], {
      relativeTo: this.ar,
      queryParams: {
        [paramKey]: null // Setting to null or undefined removes it from the URL
      },
      queryParamsHandling: 'merge' // Merges with current params so other params remain
    });

    this.cdr.markForCheck();
  }

  openModalSheet(index: number, style: IDesign) {
    console.log(style);
    this.selectedStyle = style;
    this.selectedStyleIndex = index;
    
    this.modalSheet.present();
  }

  closeModalSheet() {
    if(this.selectedStyle.amount == 0){
      this.selectedStyle.selections = [];
      this.cdr.markForCheck();
    }
    return
  }

  buildOrder() {
    let totalItems = 0
    
    for(const item of this.order.styles) {
      if(item.amount === null) {
        return;
      }

      if(item.type === DesignTypes.BESPOKE) {
        if(!item.quantity || item.quantity < 1) {
          this.presentToast(`Please click the ${item.name} style to specify quantity and color`, 'danger', 'bottom');
          return;
        }
        totalItems += item.quantity;
      } else if(item.type === DesignTypes.READYMADE) {
        if(item.selections.length == 0) {
          this.presentToast(`Please click the ${item.name} style to specify quantity and colors`, 'danger', 'bottom');
          return;  
        }
        for(const spec of item.specifications) {
          totalItems += spec.quantity;
        }
      }
    }

    this.order.totalItems = totalItems;
    console.log(this.order);

    if(!this.order.dueDate) {
      this.presentToast('Please select a due date for the order', 'danger', 'bottom');
      return;
    }

    if(this.order.totalItems == 0) {
      this.presentToast('Please select the quantity needed for each style', 'danger', 'bottom');
      return;
    }

    if(!this.order.paymentMethod) {
      this.presentToast('Please select a payment method', 'danger', 'bottom');
      return;
    }

    if(!this.order.deliveryMethod) {
      this.presentToast('Please select a delivery method', 'danger', 'bottom');
      return;
    }

    if(!this.order.client) {
      this.presentToast('Please select a client!', 'danger', 'bottom');
      return;
    }

    this.completeOrder = {
      _id: this.order._id!,
      client: this.order.client,
      orderId: '',
      styles: this.order.styles,
      totalAmount: this.order.totalAmount,
      totalItems: this.order.totalItems,
      paid: false,
      paymentMethod: this.order.paymentMethod,
      measurements: this.order.measurements,
      deliveryMethod: this.order.deliveryMethod,
      dueDate: this.order.dueDate,
      status: OrderStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
      note: this.order.note,
    }
    console.log(this.order, this.completeOrder);
    this.isPreview = !this.isPreview;
    
    this.cdr.markForCheck();
  }

  submit() {
    if(this.order._id) {
      delete this.order._id;
      this.order.status = OrderStatus.PENDING;
      this.order.paid = false;
    }

    this.order.totalAmount = this.completeOrder.totalAmount;
    this.order.totalItems = this.completeOrder.totalItems;
    
    this.orderService.createOrder(this.order).subscribe({
      next: (res: IResponse<IOrder>) => {
        this.presentToast(res.msg, 'primary', 'top');
        this.router.navigate(['app/orders']);
        this.modalCtrl.dismiss(res.data, 'order');
      },
      error: (error: HttpErrorResponse) => {
        console.log(error.error.message);
        this.presentToast(error.error.message, 'danger', 'bottom');
      }
    })
  }

  isColorSelected(color: IColors, specIndex?: number): boolean {
    return this.selectedStyle.selectedColors.some((c) => c._id === color._id);
  }

  toggleColor(color: IColors, spec?: ISpecification): void {
    let colorIndex;
  
    if(!spec) {
      colorIndex = this.selectedStyle.colors.findIndex((c) => c._id === color._id);

      if(this.isColorSelected(color)) {
        this.selectedStyle.selectedColors.splice(colorIndex, 1);
      } else {
        this.selectedStyle.selectedColors.push(color);
      }
      return;
    }
    
    colorIndex = spec.colors.findIndex((c: IColors) => c.name === color.name);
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
}
