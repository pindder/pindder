import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, IonBackButton, IonInput, IonText, ViewWillEnter, ToastController, IonList, IonItem, IonModal, IonSearchbar, IonLabel, IonIcon, IonProgressBar, IonPopover, IonButton } from '@ionic/angular';
import { ProfileService } from '../../services/profile.service';
import { countries, ICountry, IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { TokenService } from '../../services/token.service';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { Camera } from '@capacitor/camera';
import { DesignService } from '../../services/design.service';
import { forkJoin } from 'rxjs';
import { AppService } from '../../services/app.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-edit-profile',
  imports: [IonButton, IonPopover, IonProgressBar, IonIcon, IonText, IonHeader, IonContent, FormsModule, IonToolbar,
    IonTitle, IonBackButton, IonButtons, IonList, IonInput,
    IonItem, PrimaryButton, IonModal, IonSearchbar,
    IonLabel
  ],
  templateUrl: './edit-profile.html',
  styleUrl: './edit-profile.css',
})
export class EditProfile implements OnInit, ViewWillEnter{
  private tokenService = inject(TokenService);
  private designService = inject(DesignService);
  private profileService = inject(ProfileService);
  private appService = inject(AppService);
  private router = inject(Router);
  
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
  profileGallery: string[] = [];
  countries = countries;
  filteredCountries = [...this.countries];
  selectedCountry = countries[38];
  isUploading = false;

  ionViewWillEnter(): void {
    this.loadProfile();
  }

  ngOnInit(): void {
    return;
  }

  async pickPhotoBlob(){
    try {
      // 1. Pick photos from gallery (Capacitor Camera allows multiple on web/mobile)
      const galleryPhotos = await Camera.pickImages({
        quality: 90,
        limit: 1, // Set max images user can pick at once
      });

      if (!galleryPhotos.photos.length) return;

      this.isUploading = true;

      // 2. Convert each webPath to a Blob
      const blobPromises = galleryPhotos.photos.map(async (photo) => {
        const response = await fetch(photo.webPath);
        return await response.blob();
      });

      const blobs = await Promise.all(blobPromises);

      // 3. Upload all blobs concurrently to Cloudinary
      const uploadObservables = blobs.map((blob: Blob) =>
        this.designService.uploadImageToCloudinary(blob, 'pindder_profiles')
      );

      forkJoin(uploadObservables).subscribe({
        next: (responses: any[]) => {
          const newUrls = responses.map((res) => res.secure_url);
          this.updateProfileImg(newUrls[0]);
        },
        error: (err) => {
          console.error('Cloudinary multi-upload failed:', err);
          this.isUploading = false;
          this.cdr.markForCheck();
        },
      });
    } catch (error) {
      console.error('Photo selection cancelled or error:', error);
      this.isUploading = false;
      this.cdr.markForCheck();
    }
  }

  openImage() {
    this.appService.openGallery(this.profileGallery);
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

  updateProfileImg(imgUrl: string) {
    this.profile().profileImg = imgUrl;

    this.tokenService.updateProfilePreference(this.profile())
    this.isUploading = false;
    this.cdr.markForCheck();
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
    if(profileStr) {
      const profile = JSON.parse(profileStr);
      this.profile.set(profile);
      this.profileGallery.push(profile.profileImg);
    }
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
    if (!this.profile()) return;

    this.profileService.updateProfile(this.profile()).subscribe({
      next: (res: IResponse<any>) => {
        this.profile = res.data;
        // Keep TokenService local storage in sync with updated profile
        this.tokenService.setProfile(res.data);
        this.presentToast(res.msg || 'Profile updated successfully!', 'top', 'primary');
        this.router.navigate(['/app/profile']);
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
