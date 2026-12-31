import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonInputOtp, IonLabel, ToastController, IonSpinner, IonText } from '@ionic/angular';
import { AccountTypes, IVerification } from '@pindder/contracts';
import { AuthService } from '../auth.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { TokenService } from '../../services/token.service';
import { SseService } from '../../services/sse.service';
import { ChatService } from '../../services/chat.service';

@Component({
  imports: [IonSpinner,
    IonButton,
    IonContent,
    IonInputOtp,
    IonLabel,
    FormsModule, IonText],
  templateUrl: './otp.html',
  styleUrl: './otp.css',
})
export class Otp implements OnInit{
  private authService = inject(AuthService);
  private tokenService = inject(TokenService);
  private sseService = inject(SseService);
  private chatService = inject(ChatService);
  private router = inject(Router);
  private toastController = inject(ToastController);

  verificationData!: IVerification;
  acctType = AccountTypes.TAILOR;
  isLoading = false;

  ngOnInit(): void {
    this.verificationData = {
      code: ''
    };
  }

  async verifyOtp() {
    // console.log(this.verificationData);
    this.isLoading = true;
    this.authService.verifyCode(this.verificationData).subscribe({
      next: (data) => {
        this.tokenService.setPreferenceValue('account', JSON.stringify(data.account));
        // START THE REAL-TIME STREAM IMMEDIATELY
        this.sseService.connectToNotificationStream(data.account._id);
        this.sseService.connectProfileUpdateStream(data.account._id);
        this.chatService.connect(data.access_token);
        
        this.isLoading = false;
        this.router.navigate(['app'])
      }, 
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
      }
    });
  }

  async presentToast(
    msg: string,
    color: 'danger' | 'light' | 'dark' | 'success' | 'primary' | 'secondary', 
    position: 'top' | 'middle' | 'bottom'
  ) {
    const toast = await this.toastController.create({
      message: msg,
      duration: 5000,
      position: position,
      color: color,
      animated: true,
    });

    await toast.present();
  }

  checkCodeCompleted() {
    if(this.verificationData.code.length !== 6) {
      return;
    }

    this.verifyOtp();
  }

  async resendOtp() {
    const value = await this.tokenService.getPreferenceValue('email');
    
    if(value) {
      this.authService.resendCode(value, this.acctType).subscribe({
        next: (val) => {
          console.log(val);
          this.presentToast(val.msg ?? 'A new token has been sent to your email!', 'dark', 'bottom');
        }, 
        error: (error: HttpErrorResponse) => {
          console.log(error);
          this.presentToast(error.error.msg ?? 'An error has occured, please try again later!', 'danger', 'bottom');
        }
      });
    }
  }
}
