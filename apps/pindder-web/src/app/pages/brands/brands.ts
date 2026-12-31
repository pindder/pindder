import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { IonContent, IonHeader, IonList, IonTitle, IonToolbar, ViewWillEnter, IonSearchbar, InfiniteScrollCustomEvent } from '@ionic/angular';
import { DataTypes, IBrand, IProfile, IResponse } from '@pindder/contracts';
import { HttpErrorResponse } from '@angular/common/http';
import { TokenService } from '../../services/token.service';
import { ItemList } from '@pindder/shared-ui';
import { Router } from '@angular/router';
import { BrandService } from '../../services/brand.service';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-brands',
  imports: [IonSearchbar, ItemList, IonHeader, IonToolbar, IonTitle, IonContent, IonList],
  templateUrl: './brands.html',
  styleUrl: './brands.css',
})
export class Brands implements OnInit, ViewWillEnter{
  private brandService = inject(BrandService);
  private cdr = inject(ChangeDetectorRef);
  private tokenService = inject(TokenService);
  private router = inject(Router);

  account!: IProfile;
  brands: IBrand[] = [];
  dataTypes = DataTypes;
  searchSubject = new Subject<string>();

  ionViewWillEnter(): void {
    return;
  }

  async ngOnInit() {
    const profile = await this.tokenService.getProfile();
    if(profile) {
      this.account = JSON.parse(profile);
    }
    this.fetchBrands();
  }

  fetchBrands() {
    if(!this.account._id) {
      return;
    }
    
    this.brandService.getBrands().subscribe({
      next: (response: IResponse<IBrand[]>) => {
        if(response.data) this.brands = response.data;
        console.log(this.brands);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  viewBrand(id: string) {
    this.router.navigate(['app/brands/' + id]);
  }

  onSearchInput(event: any) {
    const value = event.target.value || '';
    this.searchSubject.next(value);
  }

  onIonInfinite(event: InfiniteScrollCustomEvent) {
    this.fetchBrands();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }
}
