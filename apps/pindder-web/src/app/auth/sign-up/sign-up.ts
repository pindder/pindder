import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalController, ToastController } from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { Registration, SearchCountry } from '@pindder/shared-ui';
import { countries, ICountry, TailorReg } from '@pindder/contracts';

@Component({
  selector: 'app-sign-up',
  imports: [Registration],
  templateUrl: './sign-up.html',
  styleUrl: './sign-up.css',
})
export class SignUp implements OnInit{
  private authService = inject(AuthService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private modalCtrl = inject(ModalController);
  private cdr = inject(ChangeDetectorRef);
  private ar = inject(ActivatedRoute);

  countries = countries;

  public registrationData = {
    fullname: '',
    email: '',
    countryCode: countries[38].code,
    tel: '',
    gender: '',
    referralCode: ''
  };

  public isLoading = false;
  acctType!: string

  ngOnInit(): void {
    const acctType = this.ar.snapshot.queryParamMap.get('type');

    if(acctType) {
      this.acctType = acctType;
    }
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

  async openCountriesModal() {
    const modal = await this.modalCtrl.create({
      component: SearchCountry,
    });

    await modal.present();

    const { data } = await modal.onWillDismiss();

    if(data) {
      this.selectCountry(data);
    }
  }

  selectCountry(country: ICountry) {
    this.registrationData.countryCode = country.code;
    this.cdr.markForCheck();
  }

  toLogin() {
    if(this.acctType) {
      this.router.navigate([`auth/login`], {
        queryParams: {
          type: this.acctType
        }
      });
    } else {
      this.router.navigate(['auth/login']);
    }
  }

  registerTailor() {
    this.authService.registerTailor(this.registrationData).subscribe({
      next: (val) => {
        if(val) {
          this.router.navigate(['auth/otp']);
        }
        this.isLoading = false;
      }, 
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  registerCustomer() {
    this.authService.registerUser(this.registrationData).subscribe({
      next: (val) => {
        if(val) {
          this.router.navigate(['auth/otp']);
        }
        this.isLoading = false;
      }, 
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  register($event: TailorReg) {
    console.log($event);
    
    this.isLoading = true;
    if(this.acctType) {
      this.registerCustomer();
    } else {
      this.registerTailor();
    }
  }
}
