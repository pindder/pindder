import { ChangeDetectorRef, Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, IonBackButton, ViewWillEnter, IonModal, ModalController, IonList, IonActionSheet, IonSearchbar, IonSpinner, IonButton, IonRefresher, IonRefresherContent, RefresherCustomEvent } from "@ionic/angular";
import { EmptyState } from "../../components/empty-state/empty-state";
import { OrderService } from '../../services/order.service';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { DataTypes, IClient, IDesign, IMeta, IOrderItem, IOrderWithPayment, IProfile, IResponse, OrderStatus } from '@pindder/contracts';
import { NewOrder } from '../../components/new-order/new-order';
import { ClientService } from '../../services/client.service';
import { DesignService } from '../../services/design.service';
import { ListCard } from '../../components/list-card/list-card';
import { catchError, map, Observable, of, shareReplay, Subject, tap } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { AppService } from '../../services/app.service';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { PrimaryButton } from '../../components/primary-button/primary-button';
import { TokenService } from '../../services/token.service';
import { SuccessSheet } from '../../components/success-sheet/success-sheet';

@Component({
  selector: 'app-orders',
  imports: [IonRefresherContent, IonRefresher,
    IonSpinner,
    FormsModule,
    IonModal,
    IonTitle,
    IonHeader,
    IonToolbar,
    IonContent,
    IonButtons,
    IonBackButton,
    EmptyState,
    NewOrder,
    ListCard,
    IonList,
    IonActionSheet,
    IonSearchbar,
    AsyncPipe,
    PrimaryButton,
    IonButton,
    TitleCasePipe, SuccessSheet],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class Orders implements ViewWillEnter, OnInit{
  @ViewChild('modal') modal!: IonModal;
  @ViewChild('infoModal') infoModal!: IonModal;

  private orderService = inject(OrderService);
  private clientService = inject(ClientService);
  private designService = inject(DesignService);
  private tokenService = inject(TokenService);
  private modalCtrl = inject(ModalController);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  private searchSubject = new Subject<string>();

  // Set default segment
  activeSegment = 'ALL';
  
  profile!: IProfile;
  segmentData!: Observable<IOrderItem[]>;
  isLoading = true;

  private ar = inject(ActivatedRoute);
  private appService = inject(AppService);
  presentingElement!: HTMLElement | null;
  client_id = signal<string>("");
  design_id = signal<string>("");
  client!: IClient | IProfile;
  design!: IDesign;
  dataTypes = DataTypes;
  isActionSheetOpen = false;
  actionSheetButtons = [
    {
      text: 'New Order',
      icon: 'bag-add-outline',
      handler: () => {
        this.openNewOrderModal();
      },
    },
  ]; 
  orderStatuses = Object.keys(OrderStatus);
  orders$!: Observable<IOrderItem[]>;
  filteredOrders$!: Observable<IOrderItem[]>;
  orderMetadata!: IMeta | null;
  status!: string;

  ionViewWillEnter(): void {
    this.presentingElement = document.querySelector('.ion-page');
    const client_id = this.ar.snapshot.queryParamMap.get('client');
    const design_id = this.ar.snapshot.queryParamMap.get('style');
    const status = this.ar.snapshot.queryParamMap.get('status');
    const order = this.ar.snapshot.queryParamMap.get('order');

    if(client_id) {
      this.client_id.set(client_id);
      this.fetchClient(client_id);
    } else if(design_id) { 
      this.design_id.set(design_id);
      this.fetchDesign(design_id);
    } else if(status) {
      this.status = status.toLocaleUpperCase();
      // this.activeSegment = status.toLocaleUpperCase();
      // this.fetchOrders({ status: status.toLocaleUpperCase() });
      this.fetchOrders();
    } else if(order) {
      this.fetchOrder(order);
    } else {
      this.fetchOrders();
    }
  }

  async ngOnInit() {
    this.orderStatuses.unshift('ALL');
    this.filteredOrders$ = this.appService.createSearchStream<IOrderItem>(
      this.searchSubject,
      (query) => this.orderService.searchOrders(query).pipe(
        map((res: IResponse<any>) => res.data || []),
        tap((orders) => {
          this.filteredOrders$ = of(orders);
          // console.log('Fetched Orders:', this.segmentData);
          this.cdr.markForCheck(); // Trigger change detection when new data arrives
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('Fetch Orders Error:', error);
          this.filteredOrders$ = this.orders$; // Reset on error
          this.cdr.markForCheck();
          return this.orders$; // Return empty array to keep search stream alive
        })
      ),
      (loading) => {
        this.isLoading = loading;
        this.cdr.markForCheck(); // Trigger change detection for loading state updates
      },
      // Triggered when search bar is CLEARED (query is empty)
      () => this.orderService.fetchOrders().pipe(
        map((res: IResponse<IOrderItem[]>) => res.data || [])
      )
    )
    .pipe(
      shareReplay(1), // 👈 Share execution across multiple async pipe subscriptions
      tap(() => this.cdr.markForCheck()) // Force change detection on data emit
    );

    const profile = await this.tokenService.getProfile();

    if(profile) {
      this.profile = JSON.parse(profile);
    }
  }

  handleRefresh(event: RefresherCustomEvent) {
    this.fetchOrders({ refersher: event });
  }

  onFilter(status: string) {
    this.isLoading = true;
    this.activeSegment = status;

    if(status === this.orderStatuses[0]) {
      this.filteredOrders$ = this.orders$;
      this.isLoading = false;
    } else {
      this.filteredOrders$ = this.orders$.pipe(
        map((orders: IOrderItem[]) => orders.filter(order => order.status === status)),
        shareReplay(1),
      );
      this.isLoading = false;
      console.log(this.filteredOrders$);
    }
  }

  onSegmentChanged(event: CustomEvent) {
    const selectedValue = event.detail.value;
    this.activeSegment = selectedValue;
    this.fetchDataForSegment(selectedValue);

    const paramKey = 'status';

    this.router.navigate([], {
      relativeTo: this.ar,
      queryParams: {
        [paramKey]: null
      },
      queryParamsHandling: 'merge' 
    });

    this.cdr.markForCheck();
  }

  async fetchDataForSegment(segment: string) {
    this.segmentData = of([]); // Reset data while loading

    switch (segment) {
      case 'all':
        this.fetchOrders();
        break;
      case 'pending':
        this.fetchOrders({ status: OrderStatus.PENDING });
        break;
      case 'ongoing':
        this.fetchOrders({ status: OrderStatus.ONGOING });
        break;
      case 'cancelled':
        this.fetchOrders({ status: OrderStatus.CANCELLED });
        break;
      case 'completed':
        this.fetchOrders({ status: OrderStatus.COMPLETED });
        break;
      case 'overdue':
        this.fetchOrders({ status: OrderStatus.OVERDUE });
        break;
    }
  }

  fetchOrders(payload?: { status?: string, refersher?: RefresherCustomEvent }) {
    this.isLoading = true;
    this.segmentData = of([]);

    this.orders$ = this.orderService.fetchOrders(payload?.status)
    .pipe(
      map((res: IResponse<any>) => {
        const orders = res.data || []
        this.orderMetadata = res.meta ?? null;
        return orders;
      }),
      catchError((error: HttpErrorResponse) => {
        console.error('Fetch Orders Error:', error);
        return of([]); // Return empty array on error to keep stream alive
      }),
      shareReplay(1),
    );
    this.filteredOrders$ = this.orders$;

    if(payload?.refersher) {
      payload.refersher.target.complete();
    }

    if(this.status) {
      this.onFilter(this.status);
    }

    this.isLoading = false;
    this.cdr.markForCheck();
  }

  fetchOrder(order_id: string) {
    this.orderService.fetchOrder(order_id).subscribe({
      next: (response: IResponse<IOrderWithPayment>) => {
        if(response.data?.order) {
          if(response.data.order.client) this.client = response.data.order.client
          this.openNewOrderModal(response.data.order);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  viewOrder(order_id: string) {
    // console.log(order_id);
    this.router.navigate(['/app/orders/' + order_id ]);
  }

  fetchClient(client_id: string) {
    this.clientService.fetchClient(client_id).subscribe({
      next: (res: IResponse<any>) => {
        this.client = res.data;
        this.openNewOrderModal();
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    });
  }

  fetchDesign(design_id: string) {
    this.designService.fetchDesign(design_id).subscribe({
      next: (res) => {
        //console.log(res.data);
        this.design = res.data;
        this.openNewOrderModal();
      },
      error: (error: any) => {
        console.log(error);
      }
    })
  }

  async openNewOrderModal(order?: any) {
    if(!this.profile.bankDetail) {
      this.infoModal.present()
      return;
    }

    const modal = await this.modalCtrl.create({
      component: NewOrder,
      componentProps: {
        client: this.client,
        design: this.design,
        existingOrder: order
      }
    });

    await modal.present();

    // Optionally listen for returned data when the modal is dismissed
    const { data } = await modal.onWillDismiss();
    if (data) {
      this.orders$ = this.orders$.pipe(
        map((orders: IOrderItem[]) => [data, ...orders])
      );
      this.filteredOrders$ = this.orders$;
      this.client_id.set("");
      this.design_id.set("");
      console.log(this.orders$);
    } else {
      this.fetchOrders()
    }
    this.cdr.markForCheck();
  }

  openActionSheet() {
    this.isActionSheetOpen = !this.isActionSheetOpen;
  }

  onSearchInput(event: any) {
    const value = event.target.value || '';
    this.searchSubject.next(value);
  }
}
