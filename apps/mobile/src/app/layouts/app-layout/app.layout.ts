import { Component } from '@angular/core';
import { 
  IonTabButton, 
  IonTabs, 
  IonIcon, 
  IonLabel, 
  IonTabBar, 
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { ellipse, gridOutline, bagHandleOutline, peopleOutline, colorPaletteOutline, personOutline, chatbubblesOutline } from 'ionicons/icons';

addIcons({
  'ellipse': ellipse,
  'grid-outline': gridOutline,
  'bag-handle-outline': bagHandleOutline,
  'people-outline': peopleOutline,
  'color-palette-outline': colorPaletteOutline,
  'person-outline': personOutline,
  'chatbubbles-outline': chatbubblesOutline
});

@Component({
  selector: 'app-app.layout',
  imports: [
    IonIcon, 
    IonTabButton, 
    IonTabs, 
    IonLabel, 
    IonTabBar, 
  ],
  templateUrl: './app.layout.html',
  styleUrl: './app.layout.css',
})
export class AppLayout {}
