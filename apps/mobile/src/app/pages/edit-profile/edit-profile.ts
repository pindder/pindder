import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButtons, IonContent, IonHeader, IonTitle, IonToolbar,
  IonBackButton, IonInput, IonText,
  ViewWillEnter,
  ToastController,
  IonList, IonAvatar,
  IonItem,
  IonModal,
  IonSearchbar,
  IonLabel, IonIcon } from '@ionic/angular';
import { ProfileService } from '../../services/profile.service';
import { countries, ICountry, IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { TokenService } from '../../services/token.service';
import { PrimaryButton } from '../../components/primary-button/primary-button';

@Component({
  selector: 'app-edit-profile',
  imports: [IonIcon, IonText, IonHeader, IonContent, FormsModule, IonToolbar,
    IonTitle, IonBackButton, IonButtons, IonList, IonInput,
    IonItem, PrimaryButton, IonAvatar, IonModal, IonSearchbar,
    IonLabel
  ],
  templateUrl: './edit-profile.html',
  styleUrl: './edit-profile.css',
})
export class EditProfile implements OnInit, ViewWillEnter{
  private tokenService = inject(TokenService);
  private profileService = inject(ProfileService);
  private toastCtrl = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);

  profile = signal<IProfile>({
    fullname: '',
    firstname: '',
    lastname: '',
    email: '',
    address: '',
    countryCode: countries[38].code,
    phoneNo: '',
    tel: '',
    username: '',
  });
  countries = countries;
  filteredCountries = [...this.countries];
  selectedCountry = countries[38];

  ionViewWillEnter(): void {
    this.loadProfile();
  }

  ngOnInit(): void {
    return;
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
    this.profile().countryCode = country.code;
    this.selectedCountry = country;
  }

  async loadProfile() {
    const profileStr = await this.tokenService.getProfile();
    // Fall back to initialProfile instead of null to prevent template errors
    if(profileStr) this.profile.set(JSON.parse(profileStr));
    this.cdr.markForCheck();
  }

  async presentToast(
    msg: string,
    position: 'top' | 'bottom' | 'middle' = 'top',
    color: 'danger' | 'primary' | 'light' | 'dark' | 'secondary' = 'light',
    icon?: string,
  ) {
    const toast = await this.toastCtrl.create({
      message: msg, // 👈 Assigned passed message
      icon: icon ?? '',
      color,
      position,
      duration: 2500, // 👈 Added auto-dismiss duration
    });
    
    await toast.present(); // 👈 Must call present() to show
  }

  submit() {
    if (!this.profile) return;

    this.profileService.updateProfile(this.profile()).subscribe({
      next: (res: IResponse<any>) => {
        this.profile = res.data;
        // Keep TokenService local storage in sync with updated profile
        this.tokenService.setProfile(res.data);
        this.presentToast(res.msg || 'Profile updated successfully!', 'top', 'primary');
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.error(error);
        const errorMsg = error.error?.msg || error.message || 'An error occurred';
        this.presentToast(errorMsg, 'top', 'danger');
      },
    });
  }
}
