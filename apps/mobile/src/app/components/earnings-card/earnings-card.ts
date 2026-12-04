import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { IProfile } from '@pindder/contracts';
import { IonIcon, IonButton, IonCard, IonCardHeader, IonCardSubtitle, IonCardTitle } from '@ionic/angular';
import { IonText } from "@ionic/angular";
import { fileTrayFullOutline, giftOutline } from 'ionicons/icons';
import { addIcons } from 'ionicons';

addIcons({
  'file-tray-full-outline': fileTrayFullOutline,
  'gift-outline': giftOutline,
})

@Component({
  selector: 'app-earnings-card',
  imports: [IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonText, IonIcon, IonButton],
  templateUrl: './earnings-card.html',
  styleUrl: './earnings-card.css',
})
export class EarningsCard implements OnInit{
  @Input() profile!: IProfile;
  @Output() openTransactions = new EventEmitter();
  @Output() earn = new EventEmitter();

  ngOnInit(): void {
    return;
  }
}
