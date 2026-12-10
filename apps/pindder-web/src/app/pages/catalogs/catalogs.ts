import { ChangeDetectorRef, Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CatalogService } from '../../services/catalog.service';
import { countries, DesignTypes, IColors, IDesign, IResponse, IUser } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { IonButton, IonContent, IonIcon, IonHeader, IonCardContent, IonGrid, IonRow, IonCol, IonToolbar, IonTitle, IonCardTitle, IonCard, IonBadge, IonCardHeader, IonCardSubtitle, IonButtons, IonModal } from '@ionic/angular';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { AddMeasurement, AppButton, StyleUpload } from '@pindder/shared-ui';
// import { NewStyle } from '../new-style/new-style';
import { TokenService } from '../../services/token.service';
import { AppService } from '../../services/app.service';
import { DesignService } from '../../services/design.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-catalogs',
  imports: [
    IonCardSubtitle, IonHeader, IonContent, IonButton, IonIcon,
    IonCardContent, IonGrid, IonRow, IonCol, IonToolbar, IonTitle, IonCardTitle, IonCard,
    IonBadge, IonCardHeader, IonCard, CommonModule, AppButton, IonButtons, TitleCasePipe,
    StyleUpload,
    IonModal, AddMeasurement],
  templateUrl: './catalogs.html',
  styleUrl: './catalogs.scss',
})
export class Catalogs implements OnInit{
  @ViewChild('modal') modal!: IonModal;

  private ar = inject(ActivatedRoute);
  // private modalCtrl = inject(ModalController);
  private catalogService = inject(CatalogService);
  private tokenService = inject(TokenService); 
  private designService = inject(DesignService);
  private appService = inject(AppService);
  private cdr = inject(ChangeDetectorRef);

  styles = signal<IDesign[]>([]);
  catalog_id = signal<string>('');
  isAuthenticated!: boolean;
  catalog: any;
  showUploadPage = false;

  designType = DesignTypes;
  design!: IDesign;
  newUser!: IUser;
  designTypes: string[] = [];
  sizes: string[] = [];
  selectedColors: IColors[] = [];
  availableColors: IColors[] = [];
  measurementList: any[] = [];

  countries = countries;

  uploadedImageUrls: string[] = [];
  isUploading = false;

  async ngOnInit() {
    this.isAuthenticated = await this.tokenService.isAuthenticated()  
    this.fetchCatalogs();
    this.fetchColors();

    Object.keys(DesignTypes).forEach((v) => {
      this.designTypes.push(v);
    });

    this.design = {
      name: "",
      description: "",
      amount: 0,
      category: "",
      type: "",
      specifications: [],
      images: [],
      colors: [],
      catalogDisplay: false 
    }

    if(!this.isAuthenticated){
      this.newUser = {
        fullname: '',
        email: '',
        countryCode: countries[38].code,
        tel: '',
        gender: ''
      };
      this.design.unit = 1;
    }
  }

  fetchCatalogs() {
    this.catalog_id.set(this.ar.snapshot.paramMap.get('id') ?? '');

    if(!this.catalog_id()) {
      console.log('catalog_id is empty:', this.catalog_id());
      return;
    }

    this.catalogService.fetchTailorCatalogs(this.catalog_id()).subscribe({
      next: (response: IResponse<any[]>) => {
        if(response.data) {
          this.styles.set(response.data); 
          this.catalog = response.brandInfo;
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  openCart() {
    return;
  }

  fetchColors() {
    this.appService.fetchColors().subscribe({
      next: (res: IResponse<IColors[]>) => {
        this.availableColors = res.data || [];
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  async openAddMeasurementModal() {
    this.modal.isOpen = true;
  }

  async openNewStyleModal() {
    this.showUploadPage = !this.showUploadPage;
    // const modal = await this.modalCtrl.create({
    //   component: NewStyle,
    //   componentProps: {
    //     brandInfo: this.catalog
    //   }
    // });

    // await modal.present();

    // //Listen for the selected design payload when dismissed
    // const { data } = await modal.onWillDismiss();
    // if (data) {
    //   console.log(data);
    // }
  }

  async selectAndUploadMultipleImages(event: Blob[]) {
    try {
      this.isUploading = true;
      this.cdr.markForCheck();

      const blobs = event;

      // 3. Upload all blobs concurrently to Cloudinary
      const uploadObservables = await blobs.map((blob: Blob) =>
        this.designService.uploadImageToCloudinary(blob)
      );

      forkJoin(uploadObservables).subscribe({
        next: (responses: any[]) => {
          const newUrls = responses.map((res) => res.secure_url);
          this.uploadedImageUrls = [...this.uploadedImageUrls, ...newUrls];
          this.isUploading = false;
          //console.log(this.uploadedImageUrls);
          this.cdr.markForCheck();
        },
        error: (err) => {
          console.error('Cloudinary multi-upload failed:', err);
          this.isUploading = false;
        },
      });
    } catch (error) {
      console.error('Photo selection cancelled or error:', error);
      this.isUploading = false;
    }
  }

  submit() {
    this.design.images = this.uploadedImageUrls;

    if(this.design.type === DesignTypes.BESPOKE) {
      this.design.colors = this.selectedColors;
      this.design.specifications = [];
    } else {
      this.design.colors = [];
    }

    console.log(this.design);
    console.log(this.newUser);
    console.log(this.measurementList);

    // this.designService.createDesign(this.design).subscribe({
    //   next: (res: IResponse<IDesign>) => {
    //     this.presentToast(res.msg, 'primary', 'top'); 
    //     this.closeModal.emit(res.data);
    //     this.dismissModal(res.data);
    //   }, 
    //   error: (error: HttpErrorResponse) => {
    //     console.log(error);
    //     this.presentToast(error.message, 'danger', 'top');
    //   }
    // });

    // forkJoin({
    //   user: this.authService.registerUser(this.newUser).pipe(
    //     catchError(error => {
    //       console.error('New User API failed:', error);
    //       return of(error.error); 
    //     })
    //   ),
    //   design: this.designService.createDesign(this.design).pipe(
    //     catchError(error => {
    //       console.error('New Design API failed:', error);
    //       return of(error.error);
    //     })
    //   )
    // }).subscribe({
    //   next: (results) => {
    //     console.log('User:', results.user);
    //     console.log('Design:', results.design);
    //   },
    //   error: (err) => {
    //     // If ANY of the requests fail, the whole thing errors out
    //   }
    // });

    this.designService.createUserStyle(
      this.newUser, 
      this.design, 
      this.measurementList.length > 0 ? this.measurementList[0] : null
    ).subscribe({
      next: (response: any) => {
        console.log(response);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error.error.msg);
      }
    });
  }

  submitMeasurement($event: any) {
    // console.log($event);
    this.measurementList.push($event);
    this.modal.isOpen = false;
    this.cdr.markForCheck();
  }
}
