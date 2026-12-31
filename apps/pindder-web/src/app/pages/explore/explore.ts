import { ChangeDetectorRef, Component, inject, OnInit, ViewChild } from '@angular/core';
import { IonContent, IonRow, IonGrid, IonCol, IonIcon, IonSearchbar, IonModal, IonList, IonItem, IonButton } from "@ionic/angular";
import { AccountTypes, Categories, DataTypes, IDesign, IProfile, IResponse } from '@pindder/contracts';
import { ItemList } from '@pindder/shared-ui';
import { DesignService } from '../../services/design.service';
import { HttpErrorResponse } from '@angular/common/http';
import { addIcons } from 'ionicons';
import { bagOutline, closeOutline, downloadOutline, ellipsisHorizontal, filterOutline, flagOutline, listOutline, shareOutline } from 'ionicons/icons';
import { NgTemplateOutlet } from '@angular/common';
import { TokenService } from '../../services/token.service';
import { Router } from '@angular/router';
import { ProfileCard } from '../../components/profile-card/profile-card';
import { AppService } from '../../services/app.service';

addIcons({
  'filter-outline': filterOutline,
  'ellipsis-horizontal': ellipsisHorizontal,
  'list-outline': listOutline,
  'download-outline': downloadOutline,
  'share-outline': shareOutline,
  'flag-outline': flagOutline,
  'close-outline': closeOutline,
  'bag-outline': bagOutline
});

@Component({
  selector: 'app-explore',
  imports: [IonItem, IonList, IonModal, IonSearchbar, IonIcon, IonCol, IonGrid, IonRow, IonContent, ItemList, NgTemplateOutlet, IonButton, ProfileCard],
  templateUrl: './explore.html',
  styleUrl: './explore.css',
})
export class Explore implements OnInit{
  @ViewChild('modal') modal!: IonModal;

  private tokenService = inject(TokenService);
  private readonly designService = inject(DesignService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private appService = inject(AppService);

  profile!: IProfile;
  dataType = DataTypes;
  designs!: IDesign[];
  categories = Object.values(Categories);
  sheetMode: 'filters' | 'details' = 'filters';
  selectedCategories: string[] = [];
  selectedStyleId!: string;
  isAuthenticated!: boolean;

  isSelected(category: string): boolean {
    return this.selectedCategories.includes(category);
  }

  toggleCategory(category: string): void {
    this.selectedCategories = this.isSelected(category)
      ? this.selectedCategories.filter((item) => item !== category)
      : [...this.selectedCategories, category];
  }

  async ngOnInit() {
    this.isAuthenticated = await this.tokenService.isAuthenticated();
    if(this.isAuthenticated) {
      this.profile = await this.appService.getProfile();
    }
    this.fetchStyles();  
  }

  editProfile() {
    this.router.navigate(['app/settings/profile-edit']);
  }

  fetchStyles() {
    this.designService.exploreDesigns(1, 50).subscribe({
      next: (response: IResponse<IDesign[]>) => {
        if(response.data) {
          this.designs = response.data;
          console.log(this.designs);
        }
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  onSearch($event?: any) {
    return;
  }

  addCategoryToFilterList(category: string) {
    console.log(category);
  }

  openFilter() {
    this.sheetMode = 'filters';
    this.modal.present();
  }

  viewDetailsTemplate(style_id: string) {
    this.selectedStyleId = style_id;
    this.sheetMode = 'details';
    this.modal.present();
  }

  proceedToOrder() {
    if(!this.selectedStyleId) {
      return;
    }

    this.modal.dismiss();
    if(this.isAuthenticated) {
      this.router.navigate(['app/orders'], {
        queryParams: {
          style: this.selectedStyleId
        }
      });
    } else {
      this.router.navigate(['auth/login'], {
        queryParams: {
          type: AccountTypes.USER
        }
      });
    }
  }

  reportStyle() {
    return;
  }

  downloadStyleImage() {
    return;
  }

  shareStyle() {
    return;
  }

  proceedToStyleInfo(style_id: string) {
    if(!style_id) {
      return;
    }

    if(this.isAuthenticated) {
      this.router.navigate(['app/styles/', style_id]);
    } else {
      this.router.navigate(['auth/login'], {
        queryParams: {
          type: AccountTypes.USER
        }
      });
    }
  }
}
