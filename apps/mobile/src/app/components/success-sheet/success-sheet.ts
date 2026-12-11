import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonText, IonButton, IonIcon } from '@ionic/angular';
import { PrimaryButton } from '../primary-button/primary-button';
import { arrowRedoOutline, copyOutline, informationCircleOutline, linkOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';

addIcons({
  'arrow-redo-outline': arrowRedoOutline,
  'copy-outline': copyOutline,
  'link-outline': linkOutline,
  'information-circle-outline': informationCircleOutline
})

@Component({
  selector: 'app-success-sheet',
  imports: [IonIcon, IonButton, IonText, PrimaryButton],
  templateUrl: './success-sheet.html',
  styleUrl: './success-sheet.css',
})
export class SuccessSheet {
  @Input() title = 'Success';
  @Input() content!: string;
  @Input() image!: string;
  @Input() icon!: string;
  @Input() link!: string;
  @Input() exitText = 'Done';
  @Output() exit = new EventEmitter();
  @Output() action = new EventEmitter();
}
