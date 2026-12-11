import { ChangeDetectorRef, Component, inject, OnInit, ViewChild } from '@angular/core';
import { IonTitle, IonHeader, IonToolbar, IonButtons, IonBackButton, IonList, IonContent,
  IonSearchbar, ModalController, IonInfiniteScroll,
  IonInfiniteScrollContent,
  InfiniteScrollCustomEvent, IonSpinner, 
  ToastController, IonModal, IonRefresher, IonRefresherContent, 
  RefresherCustomEvent} from "@ionic/angular";
import { DataTypes, IClient, IProfile, IResponse } from '@pindder/contracts';
import { ClientService } from '../../services/client.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ViewWillEnter } from '@ionic/angular';
import { ListCard } from '../../components/list-card/list-card';
import { NewClient } from '../../components/new-client/new-client';
import { catchError, map, Observable, of, shareReplay, Subject, tap } from 'rxjs';
import { AppService } from '../../services/app.service';
import { AsyncPipe } from '@angular/common';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { EmptyState } from '../../components/empty-state/empty-state';
import { addIcons } from 'ionicons';
import { addOutline, chevronBackOutline, ellipse, trashOutline } from 'ionicons/icons';
import { TokenService } from '../../services/token.service';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';

addIcons({
  'chevron-back-outline': chevronBackOutline,
  'trash-outline': trashOutline,
  'add-outline': addOutline,
  'ellipse': ellipse,
});

@Component({
  selector: 'app-clients',
  imports: [IonRefresherContent, IonRefresher, IonModal, IonSpinner,
    IonSearchbar,
    IonList,
    IonContent,
    IonBackButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonTitle,
    ListCard,
    IonList,
    AsyncPipe,
    PrimaryButton,
    EmptyState,
    IonInfiniteScroll,
    IonInfiniteScrollContent, SuccessSheet],
  templateUrl: './clients.html',
  styleUrl: './clients.css',
})
export class Clients implements ViewWillEnter, OnInit{
  @ViewChild('infoModal') infoModal!: IonModal;

  private clientService = inject(ClientService);
  private appService = inject(AppService);
  private tokenService = inject(TokenService);
  private cdr = inject(ChangeDetectorRef);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);
  private searchSubject = new Subject<string>();

  //clients: IClient[] =  [];
  dataTypes = DataTypes;
  clients$!: Observable<IClient[]>;
  isLoading = true;
  page = 1;
  limit = 20;
  hasMoreData = false;
  profile!: IProfile;

  ionViewWillEnter() {
    this.fetchClients();
  }

  async ngOnInit() {
    const profile = await this.tokenService.getProfile();

    if(profile) {
      this.profile = JSON.parse(profile);
      // console.log(this.profile);
    }

    this.clients$ = this.appService.createSearchStream<IClient>(
      this.searchSubject,
      (query) => this.clientService.searchClient(query).pipe(
        map((res: IResponse<any>) => res.data || []),
        tap((clients) => {
          this.clients$ = of(clients);
          console.log('Fetched Clients:', this.clients$);
          this.cdr.markForCheck(); // Trigger change detection when new data arrives
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('Fetch Orders Error:', error);
          this.clients$ = of([]); // Reset on error
          this.cdr.markForCheck();
          return of([]); // Return empty array to keep search stream alive
        })
      ),
      (loading) => {
        this.isLoading = loading;
        this.cdr.markForCheck(); // Trigger change detection for loading state updates
      },
      // Triggered when search bar is CLEARED (query is empty)
      () => this.clientService.fetchClients(this.page, this.limit).pipe(
        map((res: IResponse<IClient[]>) => res.data || [])
      )
    )
    .pipe(
      shareReplay(1), // 👈 Share execution across multiple async pipe subscriptions
      tap(() => this.cdr.markForCheck()) // Force change detection on data emit
    );
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchClients(event);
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

    await toast.present();
  }

  fetchClients(refersher?: RefresherCustomEvent) {
    this.isLoading = true;
    this.clients$ = of([]);

    this.clients$ = this.clientService.fetchClients(this.page, this.limit)
    .pipe(
      map((res: IResponse<any>) => {
        if(res.meta?.hasNextPage) {
          this.hasMoreData = true;
        }
        // this.isLoading = false;
        return res.data || []
      }),
      catchError((error: HttpErrorResponse) => {
        // console.error('Fetch Orders Error:', error);
        this.isLoading = false;
        this.presentToast(error.error.message, 'danger', 'bottom');
        return of([]); // Return empty array on error to keep stream alive
      }),
      tap(() => {
        this.isLoading = false;
        // console.log(clients);     
      })
    );

    if(refersher) {
      refersher.target.complete();
    }

    this.cdr.markForCheck();
  }

  updateClientsList(client: IClient) {
    this.clients$ = this.clients$.pipe(
      map((clients: IClient[]) => clients.filter(cl => cl._id !== client._id))
    )
    // console.log(this.clients$);
    this.cdr.markForCheck(); // Trigger change detection for OnPush
  }

  async openNewClientModal() {
    if(!this.profile.catalogUrl) {
      this.infoModal.present();
      return;
    }

    const modal = await this.modalCtrl.create({
      component: NewClient, // Standalone modal component for searching clients
      componentProps: {
        origin: DataTypes.CLIENT,
        tailorId: this.profile._id
      }
    });

    await modal.present();

    //Listen for the selected client payload when dismissed
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.updateClientsList(data);
      this.clients$ = this.clients$.pipe(
        map((clients: IClient[]) => [...clients, data])
      );
      // console.log(this.clients$)
      this.cdr.markForCheck();
    }
  }

  onSearchInput(event: any) {
    const value = event.target.value || '';
    this.searchSubject.next(value);
  }

  onIonInfinite(event: InfiniteScrollCustomEvent) {
    this.page += 1;

    this.fetchClients();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }
}
