import { ChangeDetectorRef, Component, inject, Input, OnInit, signal, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButtons, IonHeader, IonToolbar, IonTitle, IonButton, IonIcon, IonContent, IonLabel, IonList, IonItem, ModalController, IonDatetime, IonItemOptions, IonItemSliding, IonItemOption, IonTextarea, IonSelect, IonSelectOption, IonActionSheet, ToastController, IonNote, IonModal, IonItemGroup, IonItemDivider, IonText, IonAvatar } from "@ionic/angular";
import { DataTypes, DeliveryMethods, DesignTypes, IColors, IDesign, IOrder, IProfile, IResponse, ISpecification, OrderStatus, PaymentMethods } from '@pindder/contracts';
import { EmptyState, SelectionList, AppButton, Preview } from '@pindder/shared-ui';
import { AppService } from '../../services/app.service';
import { ListMeasurement } from '../list-measurement/list-measurement';
import { ViewStyle } from '../view-style/view-style';
import { NewStyle } from '../new-style/new-style';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderService } from '../../services/order.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-client-order',
  imports: [IonAvatar, IonText, IonItemDivider, IonItemGroup, IonModal, IonNote, IonActionSheet,
    IonTextarea, IonItemOption, IonItemSliding, IonItemOptions, IonDatetime,
    IonItem, IonList, IonLabel, IonIcon, IonButton, IonTitle, IonToolbar, IonHeader,
    IonButtons, IonContent, FormsModule, IonSelect, IonSelectOption,
    EmptyState, AppButton, Preview],
  templateUrl: './client-order.html',
  styleUrl: './client-order.css',
})
export class ClientOrder implements OnInit {
  @ViewChild('modal') modal!: IonModal;
  @Input() design?: IDesign;
  @Input() existingOrder!: IOrder;

  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private appService = inject(AppService);
  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  profile!: IProfile;
  isPreview = signal<boolean>(false);
  order!: IOrder;
  completeOrder!: IOrder;

  paymentMethods = Object.keys(PaymentMethods);
  deliveryMethods = Object.keys(DeliveryMethods);
  deliveryMethod = DeliveryMethods;
  paymentMethod = PaymentMethods;
  designTypes = DesignTypes;
  orderStatus = OrderStatus;
  selectedStyleIndex!: number;
  selectedStyle!: IDesign;

  isDesignActionSheetOpen = signal<boolean>(false);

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

  async ngOnInit() {
    this.profile = await this.appService.getProfile();

    if(!this.profile) {
      return;
    }

    this.initOrder();
    
    if(this.design){
      // this.isNotDuplicate(this.design);
      this.order.styles.push(this.design);
      this.initStyle(this.design);
      this.cdr.markForCheck();
    }
    
    if(this.existingOrder) {
      // console.log(this.existingOrder);
      this.order = this.existingOrder;
    }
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

  async openDesignActionSheet() {
    this.isDesignActionSheetOpen.set(true);
  }

  async openNewDesignModal() { 
    const modal = await this.modalCtrl.create({
      component: NewStyle, // Standalone modal component for searching clients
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
    }

    this.cdr.markForCheck();
  }

  async openSelectDesignModal() { 
    const modal = await this.modalCtrl.create({
      component: SelectionList, // Standalone modal component for searching clients
      componentProps: {
        searchType: DataTypes.DESIGN
      }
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
      component: ViewStyle,
      canDismiss: true,
      componentProps: {
        design: design,
        dataType: DataTypes.ORDER
      }
    });

    await modal.present();
  }
  
  initOrder() {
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
      client: this.profile?._id ?? null,
      clientRecord: this.profile
    };
    this.cdr.markForCheck();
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
    this.cdr.markForCheck();
    console.log(this.order);
  }

  dismissModal() {
    this.modalCtrl.dismiss();
  }

  async openMeasurementModal() {
    const modal = await this.modalCtrl.create({
      component: ListMeasurement,
      componentProps: {
        client_id: this.profile._id
      }
    });

    await modal.present();
  }

  openModalSheet(index: number, style: IDesign) {
    console.log(style);
    this.selectedStyle = style;
    this.selectedStyleIndex = index;
    
    this.modal.present();
  }

  removeSelectedDesign(index: number) {
    return;
  }

  onDateChange($event?: any) {
    console.log($event);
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
      clientRecord: this.profile,
      orderId: '',
      styles: this.order.styles,
      totalAmount: this.order.totalAmount,
      totalItems: this.order.totalItems,
      paid: false,
      tailor: this.order.styles[0].tailor._id,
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
    this.isPreview.set(!this.isPreview());
    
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
    this.order.tailor = this.completeOrder.tailor;
    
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
}
