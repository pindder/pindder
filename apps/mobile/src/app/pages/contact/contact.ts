import { Component, OnInit } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { IonToolbar, IonHeader, IonTitle, IonBackButton, IonButtons, IonContent } from "@ionic/angular";
import { SettingsSection } from '@pindder/contracts';
import { LibSettings } from '@pindder/shared-ui';

@Component({
  selector: 'app-contact',
  imports: [IonHeader, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent,
    /** 
    IonIcon, IonList,
    IonLabel, IonItem,*/
    LibSettings
],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact implements OnInit{
  settingsItems!: SettingsSection[];

  ngOnInit(): void {
    this.settingsItems = [
      { id: '1', name: 'Direct Channels', subItems: [
          { id: 'a', icon: 'call-outline', title: 'Phone', route: 'tel:+2349042333108', type: 'href' },
          { id: 'b', icon: 'logo-whatsapp', title: 'Whatsapp', route: 'https://wa.me/2349042333108?text=Hello,%20I%20need%20help%20with%20my%20order', type: 'href' },
          { id: 'c', icon: 'mail-outline', title: 'Email', route: 'mailto:hello@pindder.com?subject=App%20Support&body=Hi%20Team,', type: 'href' },
          { id: 'd', icon: 'globe-outline', title: 'Website', route: 'https://pindder.com/support', type: 'href' }
        ]
      },
      { id: '2', name: 'Social Media', subItems: [
          { id: 'a', icon: 'logo-linkedin', title: 'Linkedin', action: 'navigate', callback: () => this.openExternalWebpage(`https://www.linkedin.com/company/pindder/`) },
          { id: 'b', icon: 'logo-facebook', title: 'Facebook', action: 'navigate', callback: () => this.openExternalWebpage(`https://web.facebook.com/profile.php?id=61586141444014`) },
          { id: 'c', icon: 'logo-instagram', title: 'Instagram', action: 'navigate', callback: () => this.openExternalWebpage(`https://www.instagram.com/pindder.app`) },
          { id: 'd', icon: 'logo-tiktok', title: 'Tiktok', action: 'navigate', callback: () => this.openExternalWebpage(`https://www.tiktok.com/@pindder`) },
          { id: 'e', icon: 'logo-x', title: 'X (Twitter)', action: 'navigate', callback: () => this.openExternalWebpage(`https://x.com/usepindder`) },
        ]
      },
    ]
  }

  async openExternalWebpage(url: string) {
    console.log('opening browser');
    await Browser.open({ 
      url: url, 
      // toolbarColor: '#F1641D',         // Sets the header/toolbar background color
      presentationStyle: 'fullscreen',
    });
  }

  dispatchAction($event: any) {
    $event();
  }
}
