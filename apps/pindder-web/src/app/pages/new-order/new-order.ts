import { ChangeDetectorRef, Component, inject, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonModal, ModalController, ToastController, ViewWillEnter } from '@ionic/angular';
import { AccountTypes, countries, DataTypes, DeliveryMethods, DesignTypes, IClient, IDesign, IOrder, IProfile, IResponse, OrderStatus } from '@pindder/contracts';
import { CreateOrder, NewClient, SelectionList, StyleUpload } from '@pindder/shared-ui';
import { OrderService } from '../../services/order.service';
import { HttpErrorResponse } from '@angular/common/http';
import { TokenService } from '../../services/token.service';

@Component({
  selector: 'app-new-order',
  imports: [CreateOrder],
  templateUrl: './new-order.html',
  styleUrl: './new-order.css',
})
export class NewOrder implements ViewWillEnter, OnInit{
  client!: IProfile | IClient;
  design!: IDesign;
  existingOrder!: IOrder;
  @ViewChild('modal') modalSheet!: IonModal;

  private cdr = inject(ChangeDetectorRef);
  private toastCtrl = inject(ToastController);
  private modalCtrl = inject(ModalController);
  private router = inject(Router);
  private orderService = inject(OrderService);
  private tokenService = inject(TokenService);
  
  presentingElement!: HTMLElement | null;
  selectedClient!: IClient | IProfile;
  selectedStyleIndex!: number;
  selectedStyle!: IDesign;
  isTailor!: boolean;
  account!: IProfile;

  order!: IOrder;
  clients: IClient[] = [];
  designs: IDesign[] = [];
  completeOrder!: IOrder;
  isPreview = false;
  dataType = DataTypes;

  ionViewWillEnter(): void {
    // console.log(this.client);
    // console.log(this.design);
    // if(this.client && this.client._id) {
    //   this.selectedClient = this.client;
    //   this.order.client = this.client._id;
    // } else if(this.design) {
    //   if(this.order.styles.length > 0) {
    //     this.order.styles.forEach((style) => {
    //       if(style.quantity && style.quantity > 0 && style.type === DesignTypes.BESPOKE) {
    //         this.order.totalAmount = this.order.totalAmount + style.amount!;
    //       } else {
    //         style.selections = [];
    //         style.selectedColors = [];
    //         style.specifications.forEach((spec: ISpecification) => {
    //           spec.quantity = 0;
    //         });
    //       }
    //     });
    //   }
    // }
    
    // if(this.existingOrder) {
    //   this.order = this.existingOrder;
    // }
  
    // console.log(this.order);

    // if(this.order.styles.length > 0) {
    //   this.order.styles.forEach((style: IDesign) => {
    //     style.selections.forEach((selection: ISpecification) => {
    //       if(selection.quantity > 0) {
    //         this.order.totalAmount = this.order.totalAmount + selection.amount;
    //       } else {
    //         this.order.totalAmount = 0;
    //       }
    //     });
    //   });
    // }
    this.cdr.markForCheck();
  }

  async ngOnInit() {
    const profile = await this.tokenService.getProfile();
    if(profile) {
      this.account = JSON.parse(profile);
      this.isTailor = this.account.accountType === AccountTypes.TAILOR;  
    }

    if(this.account.accountType === AccountTypes.USER) {
      this.client = this.account;
    } else {
      this.client = await this.initClient()
    }
    
    this.order = this.initOrder();
    this.design = this.initDesign();

    console.log(this.order);
    this.cdr.markForCheck();
  }

  async initClient() {
    return this.client = {
      firstname: '',
      lastname: '',
      email: '',
      countryCode: countries[38].code,
      tel: '',
      gender: ''
    };
  }
  
  initOrder() {
    return this.order = {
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
      clientRecord: this.client
    };
  }

  initDesign() {
    return this.design = {
      name: "",
      description: "",
      amount: 0,
      category: "",
      type: "",
      specifications: [],
      selections: [],
      selectedColors: [],
      percentageDiscount: [],
      offer: [],
      appliedDiscount: null,
      images: [],
      colors: [],
      catalogDisplay: false
    }
  }

  async openNewClientModal() {
    if(!this.client) {
      console.log('No client Initialized!');
      return;
    }
    
    const modal = await this.modalCtrl.create({
      component: NewClient,
      componentProps: {
        client: this.client
      }
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();

    if(data) {
      this.order.clientRecord = data;
      this.order.client = data._id;
    }
  }

  async openNewDesignModal() {
    const modal = await this.modalCtrl.create({
      component: StyleUpload,
    });

    await modal.present();

    const { data } = await modal.onDidDismiss();

    if(data) {
      this.order.styles = data;
    }
  }

  async openSelectionListModal(type: string) {
    const modal = await this.modalCtrl.create({
      component: SelectionList,
      canDismiss: true,
      componentProps: {
        type: type
      }
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data && type === this.dataType.CLIENT) {
      this.order.clientRecord = data;
      this.order.client = data._id;
    } else if(data && type === this.dataType.DESIGN) {
      this.order.styles.push(data);
    }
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
        console.log(error);
      }
    })
  }
}
