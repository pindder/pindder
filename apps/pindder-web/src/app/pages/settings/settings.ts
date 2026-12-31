import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { AlertController, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, ToastController } from '@ionic/angular';
import { AccountTypes, IProfile, IResponse, SettingsSection } from '@pindder/contracts';
import { LibSettings } from '@pindder/shared-ui';
import { TokenService } from '../../services/token.service';
import { Router } from '@angular/router';
import { Browser } from '@capacitor/browser';
import { SseService } from '../../services/sse.service';
import { AppService } from '../../services/app.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-settings',
  imports: [IonContent, IonTitle, IonBackButton, IonButtons, IonToolbar, IonHeader, LibSettings],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings implements OnInit {
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private tokenService = inject(TokenService);
  private sseService = inject(SseService);
  private appService = inject(AppService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  isLoading = signal<boolean>(false);
  settingsItems!: SettingsSection[];
  account!:IProfile;

  async ngOnInit() {
    const profile = await this.tokenService.getProfile();

    if(profile) {
      this.account = JSON.parse(profile);
    }
    
    this.settingsItems = [
      { id: '1', name: 'Account Details', visibility: 'ALL', subItems: [
          { id: 'a', icon: 'pencil-outline', title: 'edit profile', route: '/app/settings/profile-edit', path: 'profile-edit', visibility: 'ALL' },
          { id: 'b', icon: 'business-outline', title: 'business details', route: '/app/settings/brand', path: 'business-details', visibility: AccountTypes.TAILOR },
          // { id: 'c', icon: 'card-outline', title: 'account details', route: '/app/settings/account-details', path: 'account-details', visibility: AccountTypes.TAILOR },
          { id: 'c', icon: 'albums-outline', title: 'pindder premium', route: '/app/settings/premium', path: 'pindder-premium', visibility: AccountTypes.TAILOR },
        ]
      },
      { id: '2', name: 'Support', visibility: 'ALL', subItems: [
          { id: 'a', icon: 'help-buoy-outline', title: 'help center', route: '/help', path: 'help' },
          { id: 'b', icon: 'headset-outline', title: 'get in touch', route: '/get-in-touch', path: 'get-in-touch' },
        ]
      },
      { id: '3', name: 'Legal', visibility: 'ALL', subItems: [
          { id: 'a', icon: 'shield-checkmark-outline', title: 'usage policy', route: '/privacy-policy', path: 'business-details' },
          { id: 'b', icon: 'document-text-outline', title: 'terms of use', route: '/terms-and-condition', path: 'account-details' },
        ]
      },
      { id: '4', name: 'Manage Profile', color: 'danger', visibility: 'ALL', subItems: [
          { id: 'a', icon: 'trash-outline', title: 'delete account', action: 'delete', callback: () => this.presentDeleteAccountConfirmationAlert() },
          { id: 'b', icon: 'log-out-outline', title: 'logout', action: 'logout', callback: () => this.presentLogoutConfirmationAlert() },
        ]
      },
    ]

    this.cdr.markForCheck();
  }

  async openExternalWebpage(url: string) {
    console.log('opening browser');
    await Browser.open({ 
      url: url, 
      toolbarColor: '#F1641D',         // Sets the header/toolbar background color
      presentationStyle: 'fullscreen',
    });
  }

  async presentLogoutConfirmationAlert() {
    const alert = await this.alertCtrl.create({
    header: `Confirm Logout`,
    message: `Are you sure you want to logout?`,
    buttons: [
        {
        text: 'Cancel',
        role: 'cancel'
        },
        {
        text: 'Logout',
        role: 'confirm',
        handler: () => {
            this.logout();
        }
        }
    ]
    });

    await alert.present();
  }

  async presentDeleteAccountConfirmationAlert() {
    const alert = await this.alertCtrl.create({
      header: `Confirmation`,
      message: `Are you sure you want to delete your account?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Proceed',
          role: 'confirm',
          handler: () => {
            this.deleteAccount();
          }
        }
      ]
    });

    await alert.present();
  }

  deleteAccount() {
    this.isLoading.set(true);
    this.appService.deleteAccount().subscribe({
      next: (response: IResponse<any>) => {
        this.tokenService.clearToken()
        this.sseService.disconnectAllEventSources();
        console.log(response.msg);
        this.isLoading.set(false);
        this.router.navigate(['/auth'], { replaceUrl: true });
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.presentToast(error.error.message, 'danger', 'bottom');
        // this.router.navigate(['/auth'], { replaceUrl: true });
      }
    })
  }

  dispatchAction($event: any) {
    $event();
  }

  async presentToast(
    msg: string,
    color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
    position: 'top' | 'middle' | 'bottom'
  ) {
    const toast = await this.toastCtrl.create({
      message: msg,
      duration: 5000,
      position: position,
      color: color,
      animated: true,
    });

    await toast.present();
  }

  logout() {
    this.isLoading.set(true);
    // START THE REAL-TIME STREAM IMMEDIATELY
    this.appService.logout().subscribe({
      next: (res: any) => {
        console.log(res.msg);
        this.tokenService.clearToken();
        this.sseService.disconnectAllEventSources();
        this.isLoading.set(false);
        this.router.navigate(['/auth'], { replaceUrl: true });
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.presentToast(error.error.message, 'danger', 'bottom');
        // this.router.navigate(['/auth'], { replaceUrl: true });
      }
    });
  }
}
