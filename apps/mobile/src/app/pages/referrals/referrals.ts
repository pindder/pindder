import { ChangeDetectorRef, Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { IonBackButton, IonNote, IonButtons, IonCard, IonCardContent, 
  IonContent, IonHeader, IonIcon, IonText, IonTitle, IonToolbar, 
  IonGrid, IonRow, IonCol, IonLabel, IonItem, IonList, IonListHeader, 
  IonModal,
  ToastController
} from '@ionic/angular';
import { IProfile, IResponse } from '@pindder/contracts';
import { TokenService } from '../../services/token.service';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { AppService } from '../../services/app.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Share } from '@capacitor/share';
import { FormsModule } from '@angular/forms';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';
import { addIcons } from 'ionicons';
import { walletOutline } from 'ionicons/icons';

addIcons({
  'wallet-outline': walletOutline,
});

@Component({
  imports: [IonModal, IonList, IonCol,
    IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
    IonContent, IonCard, IonCardContent, IonCard, IonText, IonIcon,
    IonGrid, IonRow, IonLabel, IonItem, IonListHeader, PrimaryButton,
    IonNote, FormsModule, SuccessSheet],
  templateUrl: './referrals.html',
  styleUrl: './referrals.css',
})
export class Referrals implements OnInit{
  @ViewChild('modal') modal!: IonModal;

  private tokenService = inject(TokenService);
  private appService = inject(AppService);
  private cdr = inject(ChangeDetectorRef);
  private toastCtrl = inject(ToastController);
  
  profile!: IProfile;
  // Signal to track if sharing is supported
  isSharingSupported = signal<boolean>(false);

  async ngOnInit() {
    this.loadProfile();

    try {
      // Check if the current platform/browser supports sharing
      const result = await Share.canShare();
      this.isSharingSupported.set(result.value);
    } catch (error) {
      console.error('Error checking share capability:', error);
      this.isSharingSupported.set(false);
    }
  }

  fetchReferrals() {
    this.appService.getReferrals().subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          console.log(response.data);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  async shareLink() {
    if (!this.isSharingSupported()) return;

    try {
      await Share.share({
        title: 'Check out pindder!',
        text: 'Hey, kindly use my referral link to sign up on pindder.',
        url: `https://pindder.com?referral_code=${this.profile.referralCode}`, // The link you want to share
        dialogTitle: 'Share pindder with friends', // Android only title for the popup
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }

  async loadProfile() {
    const profileStr = await this.tokenService.getProfile();
    
    if(profileStr){
      this.profile = JSON.parse(profileStr);
      this.fetchReferrals();
      console.log(this.profile);
    }
    
    this.cdr.markForCheck();
  }

  async copyReferralCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      await this.showToast('Referral link copied to clipboard!');
    } catch (err) {
      await this.showToast('Failed to copy link. Please copy manually.');
    }
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message,
      duration: 2000,
      position: 'bottom',
      color: 'dark'
    });
    await toast.present();
  }

  dismissModal() {
    this.modal.dismiss();
  }
}
