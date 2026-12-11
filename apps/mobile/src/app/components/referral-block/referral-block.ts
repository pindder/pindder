import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonIcon, IonButton, IonLabel, IonCard, IonCardContent, IonText } from "@ionic/angular";
import { IProfile } from '@pindder/contracts';
import { addIcons } from 'ionicons';
import { arrowRedoOutline, copyOutline, ellipse, linkOutline } from 'ionicons/icons';

addIcons({
  'arrow-redo-outline': arrowRedoOutline,
  'copy-outline': copyOutline,
  'link-outline': linkOutline,
  'ellipse': ellipse
})

@Component({
  selector: 'app-referral-block',
  imports: [IonCard,
    IonLabel,
    IonButton,
    IonIcon, IonCardContent, IonText],
  templateUrl: './referral-block.html',
  styleUrl: './referral-block.css',
})
export class ReferralBlock {
  @Input() profile!: IProfile;
  @Output() action = new EventEmitter();
  @Output() share = new EventEmitter();
}
