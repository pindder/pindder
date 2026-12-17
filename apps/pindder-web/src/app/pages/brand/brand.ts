import { ChangeDetectorRef, Component, inject, signal, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonContent, IonInput, IonItem, IonList,
  IonTextarea, IonIcon, ModalController,
  ToastController, AlertController, IonModal, IonButton, IonTitle, IonToolbar, IonButtons, IonHeader, IonSearchbar, IonSpinner, IonBackButton } from "@ionic/angular";
import { countries, IAddress, IBankDetail, IBrand, ICountry, IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { IonText } from "@ionic/angular";
import { IonLabel } from "@ionic/angular";
import { TokenService } from '../../services/token.service';
import { IonItemSliding, IonItemOptions, IonItemOption } from "@ionic/angular";
import { AppService } from '../../services/app.service';
import { Browser } from '@capacitor/browser';
import { AddAddress, AppButton, EmptyState, SearchCountry } from '@pindder/shared-ui';
import { Router } from '@angular/router';
import { BrandService } from '../../services/brand.service';

@Component({
  selector: 'app-brand',
  imports: [IonBackButton, 
    IonSpinner, 
    IonSearchbar, 
    IonHeader, 
    IonButtons, 
    IonToolbar, 
    IonTitle, 
    IonButton,
    IonModal,
    IonItemOption,
    IonItemOptions,
    IonItemSliding,
    IonLabel, IonText,
    IonIcon,
    IonList,
    IonItem,
    IonInput,
    IonContent,
    FormsModule,
    AppButton,
    IonTextarea, 
    EmptyState, 
    AppButton
  ],
  templateUrl: './brand.html',
  styleUrl: './brand.css',
})
export class Brand implements OnInit {
  @ViewChild('modal') modal!: IonModal;
  @ViewChild('newAccountModal') newAccountModal!: IonModal;
  
  private brandService = inject(BrandService);
  private cdr = inject(ChangeDetectorRef);
  private tokenService = inject(TokenService);
  private appService = inject(AppService);
  private modalController = inject(ModalController);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private modalCtrl = inject(ModalController);
  private router = inject(Router);

  address!: IAddress;
  isLoading = true;
  profile!: IProfile;
  brand = signal<IBrand>({
    name: '',
    bio: '',
    email: '',
    country: countries[38].name,
    countryCode: countries[38].code,
    website: '',
    tel: '',  
  });
  bankDetail: IBankDetail = {
    bankName: '',
    accountName: '',
    accountNo: '',
  };
  addresses: IAddress[] = [];
  countries = countries;
  bvn!: string;
  bank_list: any[] = [];
  filteredBanks: any[] = [];
  selectedCountry = countries[38];
  countrySelectionElement!: string;

  ngOnInit(): void {
    this.fetchBanks();
    this.loadProfile();
  }

  async loadProfile() {
    const profileStr = await this.tokenService.getProfile();
    if(profileStr) this.profile = JSON.parse(profileStr);
    this.cdr.markForCheck();
    
    this.getBrand(this.profile); 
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

  async openNewAddressModal(address?: IAddress) {
    const modal = await this.modalController.create({
      component: AddAddress,
      componentProps: {
        address: address ?? null
      }
    });

    await modal.present();
  }

  onSearch($event: CustomEvent) {
    const query = ($event.detail.value ?? '').trim().toLowerCase();

    if (!query) {
      this.filteredBanks = [...this.bank_list];
      return;
    }

    this.filteredBanks = this.bank_list.filter((bank) => bank.name.toLowerCase().includes(query));
  }

  setElem(element: string) {
    this.countrySelectionElement = element;
  }

  selectCountry(country: ICountry) {
    if(this.countrySelectionElement == 'country') {
      this.brand().country = country.name;
    } else{
      this.brand().countryCode = country.code;
      this.selectedCountry = country;
    }
    this.cdr.markForCheck();
  }

  resetBanks() {
    this.filteredBanks = [...this.bank_list];
  }

  selectBank(bank: any) {
    // console.log(bank);
    this.bankDetail.bankName = bank.name;
    this.bankDetail.sortCode = bank.code;
  }

  async openNewAccountModal(account?: IBankDetail) {
    if(account) {
      this.bankDetail = account;
    }

    this.newAccountModal.present();
  }

  getBrand(profile: IProfile) {
    if(!profile._id) {
      this.isLoading = false;
      return;
    }

    this.brandService.getBrand(profile._id).subscribe({
      next: (response: IResponse<IBrand>) => {
        if(response.data) {
          this.brand.set(response.data);

          const country = this.countries.find(c => c.code === response.data?.countryCode);

          if(country) {
            this.selectedCountry = country;
          }
          
          this.getAddresses(this.brand());
          this.isLoading = false;
          this.cdr.markForCheck();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    })
  }

  fetchBankDetails() {
    this.appService.fetchPayoutDetail().subscribe({
      next: (response: IResponse<IBankDetail[]>) => {
        if(response.data) this.bankDetail = response.data[0];
        // this.bankDetail.bank = this.bankDetail.meta.bank_name;
        // console.log(response.data);
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(`${error.error.msg}`, 'danger', 'bottom');
      }
    });
  }

  fetchBanks() {
    this.appService.fetchBanks().subscribe({
      next: (response: any) => {
        this.bank_list = response;
        this.filteredBanks = response;
        // console.log(this.bank_list);
        this.fetchBankDetails();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  getAddresses(brand: IBrand) {
    if(!brand._id) {
      return;
    }

    this.brandService.getAddresses(brand._id).subscribe({
      next: (response: IResponse<IAddress[]>) => {
        if(response.data) {
          this.addresses = response.data;
          this.cdr.markForCheck();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  async manageAccount() {
    const url = await this.appService.manageStripeAccount()

    if(url) {
      Browser.open({
        url: url,
        presentationStyle: 'fullscreen',
        toolbarColor: 'primary',
      });
    }
  }

  openAddressesModal() {
    this.modal.present();
  }

  updateCountryCode(event: unknown) {
    const country = this.countries.find(c => c.name == event); 
    this.brand.update(b => b ? {...b, countryCode: country?.code} : b);
  }

  dismissModal() {
    this.modalController.dismiss();
  }

  createBrand() {
    this.isLoading = true;
    this.brandService.createBrand(this.brand()).subscribe({
      next: (response: IResponse<IBrand>) => {
        this.presentToast(response.msg, 'primary', 'top');
        this.isLoading = false;
        this.cdr.markForCheck();
        this.router.navigate(['app/profile']);
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.msg, 'danger', 'top');
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  updateBrand() {
    this.isLoading = true;
    this.brandService.updateBrand(this.brand()).subscribe({
      next: (response: IResponse<IBrand>) => {
        this.presentToast(response.msg, 'primary', 'top');
        this.cdr.markForCheck();
        this.isLoading = false;
        this.router.navigate(['app/settings']);
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.msg, 'danger', 'top');
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  submit() {
    if(this.brand()._id) {
      this.updateBrand();
    } else {
      this.createBrand();
    }
  }

  editAddress() {
    this.openNewAddressModal()
  }

  deleteAccount() {
    this.isLoading = true;
    this.appService.deleteBankDetail(this.profile.bankDetail ?? this.bankDetail._id).subscribe({
      next: (res: IResponse<any>) => {
        // console.log(res);
        this.isLoading = false;
        this.modalController.dismiss();
        this.presentToast(res.msg, 'primary', 'top');
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        // console.log(error);
        this.isLoading = false;
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.cdr.markForCheck();
      }
    })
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

    this.isLoading = false;
    await toast.present();
  }

  async presentDeleteAlert(data: IAddress) {
    const alert = await this.alertCtrl.create({
      header: `Confirm Action`,
      message: `Are you sure you want to delete this information?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'confirm',
          handler: () => {
            this.deleteAddress(data);
          }
        }
      ]
    });

    await alert.present();
  }

  async presentDeleteAccountAlert() {
    const alert = await this.alertCtrl.create({
      header: `Confirm Action`,
      message: `Are you sure you want to delete this information?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'confirm',
          handler: () => {
            this.deleteAccount();
          }
        }
      ]
    });

    await alert.present();
  }

  deleteAddress(address: IAddress) {
    this.isLoading = true;
    if(!address._id) {
      return;
    }

    this.brandService.deleteAddress(address._id).subscribe({
      next: (response: IResponse<unknown>) => {
        if(response.data) {
          this.presentToast(response.msg, 'primary', 'top');
          this.cdr.markForCheck();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.presentToast(error.error.message, 'danger', 'top');
        this.cdr.markForCheck();
      }
    })
  }

  submitBankDetail() {
    if(this.bankDetail._id) {
      this.appService.updatePayoutDetail(this.bankDetail).subscribe({
        next: (response: IResponse<IBankDetail>) => {
          this.presentToast(response.msg, 'primary', 'top');
          
          this.dismissModal();
          this.cdr.markForCheck();
        },
        error: (error: HttpErrorResponse) => {
          this.presentToast(error.error.message, 'primary', 'top');
        }
      });
    } else {
      this.appService.createNewPayoutDetail(this.bankDetail).subscribe({
        next: (response: IResponse<IBankDetail>) => {
          this.presentToast(response.msg, 'primary', 'top');
          this.dismissModal();
          this.cdr.markForCheck();
        },
        error: (error: HttpErrorResponse) => {
          this.presentToast(error.error.message, 'primary', 'top');
        }
      });
    }
  }

  createAddress() {
    this.brandService.createAddress(this.address).subscribe({
      next: (response: IResponse<IAddress>) => {
        if(response.data) {
          this.cdr.markForCheck();
          this.dismissModal();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  updateAddress() {
    this.brandService.updateAddress(this.address).subscribe({
      next: (response: IResponse<IAddress>) => {
        if(response.data) {
          this.cdr.markForCheck();
          this.dismissModal();
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  submitAddress() {
    if(this.address._id) {
      this.updateAddress()
    } else {
      this.createAddress();
    }
  }
}
