import { ChangeDetectorRef, Component, inject, Input, OnInit } from '@angular/core';
import { IonIcon, IonList, IonItem, IonLabel, IonItemGroup, IonItemDivider, IonButton, IonContent, ToastController, IonNote, ModalController } from "@ionic/angular";
import { DeliveryMethods, DesignTypes, IColors, IDesign, IOrderStyle, ISpecification, PaymentMethods } from '@pindder/contracts';
import { AppService } from '../../services/app.service';

@Component({
  selector: 'app-cart-item-selection',
  imports: [IonNote, IonContent, IonButton, IonItemDivider, IonItemGroup, IonLabel, IonItem, IonList, IonIcon, ],
  templateUrl: './cart-item-selection.html',
  styleUrl: './cart-item-selection.css',
})
export class CartItemSelection implements OnInit{
  private cdr = inject(ChangeDetectorRef);
  private appService = inject(AppService);
  private toastCtrl = inject(ToastController);
  private modalCtrl = inject(ModalController);
  
  @Input() catalog!: any;
  @Input() design!: IDesign;

  selectedStyle!: IOrderStyle;
  selectedColors: IColors[] = [];
  deliveryMethods = Object.keys(DeliveryMethods);
  deliveryMethod = DeliveryMethods;
  designTypes = DesignTypes;
  paymentMethods = Object.keys(PaymentMethods);
  paymentMethod = PaymentMethods;

  ngOnInit(): void {
    this.selectedStyle = {
      _id: this.design._id,
      amount: this.design.amount ?? null,
      description: this.design.description ?? null,
      dueDate: '',
      images: this.design.images,
      type: this.design.type,
      name:  this.design.name,
      specifications: this.design.specifications,
      selections: [],
      colors: [],
      selectedColors: [],
      catalogDisplay: false,
      //design: data,
      totalAmount: 0,
      totalItems: 0,
      quantity: 0
    }
  }

  decrementQuantity(specification: ISpecification) {
    const index = this.selectedStyle.specifications.indexOf(specification);

    if(this.selectedStyle.selections && this.selectedStyle.selections.length > 0) {
      const selection = this.selectedStyle.selections.find((selection) => selection.size === this.selectedStyle.specifications[index].size);
      if(selection && selection.quantity > 0) {
        selection.inStock! += 1;
        selection.quantity -= 1;
        this.selectedStyle.selections[index] = selection;
        this.selectedStyle.totalAmount -= selection.amount; 
      }

    }
    //console.log(this.selectedStyle.selections);
    this.cdr.markForCheck();
  }

  incrementQuantityBespoke() {
    if(this.selectedStyle.amount === null) {
      return;
    }

    this.selectedStyle.quantity++;
    // this.order.totalAmount += this.selectedStyle.amount;
  }

  decrementQuantityBespoke() {
    if(this.selectedStyle.amount === null) {
      return;
    }

    if(this.selectedStyle.quantity > 0) {
      this.selectedStyle.quantity--;
      // this.order.totalAmount -= this.selectedStyle.amount;
    }
  }

  incrementQuantity(specification: ISpecification) {
    const specIndex = this.selectedStyle.specifications.indexOf(specification);
    if(this.selectedStyle.selections.length > 0) {
      const selection = this.selectedStyle.selections.find((selection) => selection.size === this.selectedStyle.specifications[specIndex].size);
      
      if(selection) {
        selection.inStock! -= 1;
        selection.quantity += 1;
        this.selectedStyle.selections[specIndex] = selection;
        this.selectedStyle.totalAmount += selection.amount;
        // this.order.totalAmount += selection.amount;
      } else {
        this.selectedStyle.selections.push({ 
          ...this.selectedStyle.specifications[specIndex], 
          inStock: this.selectedStyle.specifications[specIndex].quantity - 1, 
          quantity: 1 
        });
      }
    }else {
      this.selectedStyle.selections.push({ 
        ...this.selectedStyle.specifications[specIndex], 
        inStock: this.selectedStyle.specifications[specIndex].quantity - 1, 
        quantity: 1 
      });
    }
    //console.log(this.selectedStyle);

    //console.log(this.order);
    this.cdr.markForCheck();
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
    this.cdr.markForCheck();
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

  async addToCart() {
    const catalogName = this.catalog.name;
    this.selectedStyle.colors = this.design.colors;
    this.selectedStyle.selectedColors = this.selectedColors;
    this.selectedStyle.totalItems = this.selectedStyle.quantity;
    this.selectedStyle.totalAmount = this.selectedStyle.amount! * this.selectedStyle.quantity;

    this.appService.idxDB.put('cart', { ...this.selectedStyle, catalogName });
    await this.appService.idxDB.countFromIndex('cart', 'by-catalog', catalogName);
    await this.appService.idxDB.getAllFromIndex('cart', 'by-catalog', catalogName);
    this.presentToast(`${this.selectedStyle.name} has been added to cart!`, 'primary', 'top');
    this.cdr.markForCheck();
    this.dismissModal();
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

  dismissModal() {
    this.modalCtrl.dismiss(this.selectedStyle, 'selected');
  }
}
