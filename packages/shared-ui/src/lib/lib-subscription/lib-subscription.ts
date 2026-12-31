import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IProfile } from '@pindder/contracts';
import { IonIcon, IonList, IonItem } from '@ionic/angular';
import { AppButton } from '../app-button/app-button';

@Component({
  selector: 'lib-subscription',
  imports: [IonIcon, AppButton, IonList, IonItem],
  templateUrl: './lib-subscription.html',
  styleUrl: './lib-subscription.css',
})
export class Subscription {
  @Input() isLoading!: boolean;
  @Input() profile!: IProfile;
  @Input() sub!: any;
  @Input() isNative = true;

  @Output() cancelSubscription = new EventEmitter();
  @Output() upgradeSubscription = new EventEmitter();
  @Output() explorePlans = new EventEmitter();
}
