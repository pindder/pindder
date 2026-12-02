import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonHeader, IonIcon, IonItem, IonLabel, IonList, 
    IonTitle, IonToolbar
} from '@ionic/angular';
import { SettingsSection } from '@pindder/contracts';
import { addIcons } from 'ionicons';
import { addOutline, checkmarkOutline, chevronBackOutline, chevronExpandOutline, chevronForwardOutline, closeOutline, createOutline, ellipse, trashOutline } from 'ionicons/icons';

addIcons({
  'checkmark-outline': checkmarkOutline,
  'close-outline': closeOutline,
  'chevron-expand-outline': chevronExpandOutline,
  'chevron-forward-outline': chevronForwardOutline,
  'chevron-back-outline': chevronBackOutline,
  'trash-outline': trashOutline,
  'add-outline': addOutline,
  'ellipse': ellipse,
  'create-outline': createOutline,
  'logo-whatsapp': 'https://cdn.jsdelivr.net/npm/ionicons@7.1.0/dist/svg/logo-whatsapp.svg',
});

@Component({
  selector: 'lib-settings',
  imports: [
    IonHeader,
    IonTitle,
    IonToolbar,
    CommonModule,
    FormsModule,
    IonIcon,
    IonItem,
    IonList,
    IonLabel,
    RouterLink,
],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class LibSettings implements OnInit{
    @Input() displayHeader = false;
    @Input() settingsItems!: SettingsSection[];
    @Input() accountType!: string;
    @Output() action = new EventEmitter<() => void>();

    ngOnInit(): void {
        return;
    }
}
