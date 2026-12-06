import { ChangeDetectorRef, Component, inject, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonInput, IonItem, IonIcon, IonButton, IonContent, 
  IonText, 
  ToastController,
  IonModal,
  IonHeader,
  IonSearchbar, IonLabel, IonList, IonSpinner } from "@ionic/angular";
import { countries, ICountry, TailorReg } from '@pindder/contracts';
import { AuthService } from '../auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-register',
  imports: [IonSpinner, IonList, IonLabel, 
    IonContent,
    IonButton,
    IonIcon,
    IonInput,
    FormsModule,
    IonItem,
    RouterLink,
    IonText,
    IonHeader,
    IonSearchbar,
    IonModal
],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register implements OnInit{
  @ViewChild('modal') modal!: IonModal;

  private authService = inject(AuthService);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);

  registrationData!: TailorReg;
  countries = countries;
  filteredCountries = [...this.countries];
  isLoading = false;
  selectedCountry = countries[38];

  ngOnInit(): void {
    this.registrationData = {
      fullname: '',
      email: '',
      countryCode: countries[38].code,
      tel: '',
      gender: '',
      referralCode: ''
    };
  }

  onSearch($event: CustomEvent) {
    const query = ($event.detail.value ?? '').trim().toLowerCase();

    if (!query) {
      this.filteredCountries = [...this.countries];
      return;
    }

    this.filteredCountries = this.countries.filter(
      (country) =>
        country.name.toLowerCase().includes(query) ||
        country.code.toLowerCase().includes(query)
    );
  }

  resetCountries() {
    this.filteredCountries = [...this.countries];
  }

  selectCountry(country: ICountry) {
    this.registrationData.countryCode = country.code;
    this.selectedCountry = country;
  }

  onSignUp() {
    this.isLoading = !this.isLoading;

    console.log('Registering user:', this.registrationData);
    this.register();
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

  register() {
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
}
