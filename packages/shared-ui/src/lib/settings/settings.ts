import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonHeader, IonIcon, IonItem, IonLabel, IonList, 
    IonTitle, IonToolbar
} from '@ionic/angular';
import { SettingsSection } from '@pindder/contracts';
import { addIcons } from 'ionicons';
import { addOutline, albumsOutline, businessOutline, callOutline, checkmarkOutline, chevronBackOutline, chevronExpandOutline, chevronForwardOutline, closeOutline, createOutline, documentTextOutline, ellipse, globeOutline, headsetOutline, helpBuoyOutline, logoFacebook, logoInstagram, logoLinkedin, logoTiktok, logOutOutline, logoWhatsapp, logoX, mailOutline, shieldCheckmarkOutline, trashOutline } from 'ionicons/icons';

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
  'business-outline': businessOutline,
  'logo-whatsapp': logoWhatsapp,
  'headset-outline': headsetOutline,
  'help-buoy-outline': helpBuoyOutline,
  'albums-outline': albumsOutline,
  'document-text-outline': documentTextOutline,
  'shield-checkmark-outline': shieldCheckmarkOutline,
  'log-out-outline': logOutOutline,
  'globe-outline': globeOutline,
  'call-outline': callOutline,
  'mail-outline': mailOutline,
  'logo-linkedin': logoLinkedin,
  'logo-facebook': logoFacebook,
  'logo-instagram': logoInstagram,
  'logo-x': logoX,
  'logo-tiktok': logoTiktok,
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
