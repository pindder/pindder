import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { 
  IonTitle, IonBackButton, IonButtons, IonToolbar, IonHeader, ToastController, 
  IonContent, IonRefresherContent, IonRefresher, RefresherCustomEvent, IonIcon, 
  IonButton 
} from "@ionic/angular";
import { BrandService } from '../../services/brand.service';
import { HttpErrorResponse } from '@angular/common/http';
import { IBrand, IResponse, NewConversation } from '@pindder/contracts';
import { ActivatedRoute, Router } from '@angular/router';
import { ChatService } from '../../services/chat.service';

@Component({
  selector: 'app-view-brand',
  imports: [IonButton, IonIcon, IonRefresher, IonRefresherContent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent],
  templateUrl: './view-brand.html',
  styleUrl: './view-brand.css',
})
export class ViewBrand implements OnInit{
  private brandService = inject(BrandService);
  private chatService = inject(ChatService);
  private ar = inject(ActivatedRoute);
  private router = inject(Router);
  private toastController = inject(ToastController);
  private cdr = inject(ChangeDetectorRef);

  isLoading = signal<boolean>(true);
  brand_id: string | null = null;
  brand!: IBrand;
  newConversation!: NewConversation;

  ngOnInit(): void {
    this.brand_id = this.ar.snapshot.paramMap.get('id');
    this.fetchBrand();
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchBrand(event);
  }

  fetchBrand(refresher?: RefresherCustomEvent) {
    this.isLoading.set(true);
    if(!this.brand_id) {
      this.isLoading.set(false);
      return;
    }

    this.brandService.getBrand(this.brand_id).subscribe({
      next: (response: IResponse<IBrand>) => {
        if(response.data) {
          this.brand = response.data;
          console.log(this.brand);
        }
        this.isLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.isLoading.set(false);
        this.presentToast(error.error.message, 'danger', 'bottom');
      },
      complete: () => {
        if(refresher) {
          refresher.target.complete()
        }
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

  async startConversation() {
    this.newConversation = {
      recipientId: this.brand.admin._id
    };

    console.log(this.newConversation);
    this.createConversation();
  }

  async createConversation () {
    this.isLoading.set(true);
    this.chatService.createConversation(this.newConversation).subscribe({
      next: (response: IResponse<any>) => {
        if(response.data) {
          console.log(response.data);
          this.isLoading.set(false);
          this.router.navigate([`chat/`, response.data._id]);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
        this.presentToast(error.error.message, 'danger', 'bottom');
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    })
  }
}
