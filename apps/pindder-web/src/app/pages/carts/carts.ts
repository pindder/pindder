import { ChangeDetectorRef, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { 
  IonButton, IonRow, IonCol, IonCard, IonGrid, IonCardHeader, IonCardTitle, 
  IonCardSubtitle, IonCardContent, IonIcon, AlertController 
} from "@ionic/angular";
import { IDesign } from '@pindder/contracts';
import { EmptyState, AppButton } from '@pindder/shared-ui';

@Component({
  selector: 'app-carts',
  imports: [IonIcon, IonCardContent, IonCardSubtitle, IonCardTitle, IonCardHeader, IonGrid, IonCard, IonCol, IonRow, IonButton, EmptyState, AppButton],
  templateUrl: './carts.html',
  styleUrl: './carts.css',
})
export class Carts {
  @Input() hasBrand = false;
  @Input() cartItems!: IDesign[];
  @Output() clearCart = new EventEmitter();
  @Output() removeItem = new EventEmitter<string>();
  @Output() hideCart = new EventEmitter();
  @Output() checkout = new EventEmitter();
  @Output() order = new EventEmitter();

  private alertCtrl = inject(AlertController);
  private cdr = inject(ChangeDetectorRef);

  incrementQuantity(design: IDesign) {
    return;
  }

  async presentRemoveCartItemConfirmationAlert(design: IDesign) {
    if(!design._id) {
      return;
    }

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
            this.removeItem.emit(design._id);
            this.cdr.markForCheck();
          }
        }
      ]
    });

    await alert.present();
  }
}
