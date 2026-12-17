import { Component, inject, Input } from '@angular/core';
import { Gender, IUser } from '@pindder/contracts';
import { IonItem, IonInput, IonSelect, IonSelectOption, IonContent, IonList, ModalController, IonButton, IonIcon } from "@ionic/angular";
import { TelInput, AppButton } from '@pindder/shared-ui';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-visitor',
  imports: [IonInput, IonItem, TelInput, IonSelect, IonSelectOption, FormsModule, IonContent, IonList, AppButton, IonButton, IonIcon],
  templateUrl: './visitor.html',
  styleUrl: './visitor.css',
})
export class Visitor {
  private modalCtrl = inject(ModalController);

  @Input() userObject!: IUser;

  genders = Object.keys(Gender);

  setCountryCode(country: string) {
    this.userObject.countryCode = country;
  }

  setTelephone(tel: string) {
    this.userObject.tel = tel;
  }

  dismissModal(data?: IUser) {
    if(data) {
      this.modalCtrl.dismiss(this.userObject, 'details');
    } else {
      this.modalCtrl.dismiss();
    }
  }
}
