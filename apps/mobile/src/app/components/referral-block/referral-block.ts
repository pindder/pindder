import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon, IonButton, IonLabel, IonCard, IonCardContent } from "@ionic/angular";
import { IProfile } from '@pindder/contracts';

@Component({
  selector: 'app-referral-block',
  imports: [IonCard,
    IonLabel,
    IonButton,
    IonIcon, IonCardContent],
  templateUrl: './referral-block.html',
  styleUrl: './referral-block.css',
})
export class ReferralBlock {
  @Input() profile!: IProfile;
  @Output() action = new EventEmitter();
  @Output() share = new EventEmitter();
}
