import { ChangeDetectorRef, Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { IonTitle, IonHeader, IonToolbar, IonContent, ViewWillEnter, 
  ModalController, IonSearchbar, IonInfiniteScrollContent, IonInfiniteScroll, 
  InfiniteScrollCustomEvent 
} from "@ionic/angular";
import { AppService } from '../../services/app.service';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, Observable, of, shareReplay, Subject, tap } from 'rxjs';
import { AccountTypes, countries, DataTypes, DeliveryMethods, IClient, IDesign, IOrder, IProfile, IResponse, OrderStatus } from '@pindder/contracts';
import { AsyncPipe } from '@angular/common';
import { AppButton, EmptyState, ItemList } from '@pindder/shared-ui';
import { HttpErrorResponse } from '@angular/common/http';
import { OrderService } from '../../services/order.service';
import { TokenService } from '../../services/token.service';
import { NewOrder } from '../new-order/new-order';
import { DesignService } from '../../services/design.service';
import { ClientService } from '../../services/client.service';
import { ClientOrder } from '../client-order/client-order';

@Component({
  selector: 'app-orders',
  imports: [IonInfiniteScroll, IonInfiniteScrollContent, IonContent,
    IonToolbar, IonHeader, IonTitle, EmptyState,
    IonSearchbar, AsyncPipe, AppButton, ItemList
  ],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class Orders implements ViewWillEnter, OnInit, OnDestroy{
  private orderService = inject(OrderService);
  private designService = inject(DesignService);
  private clientService = inject(ClientService);
  private appService = inject(AppService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private modalCtrl = inject(ModalController);
  private searchSubject = new Subject<string>();
  private tokenService = inject(TokenService);
  private ar = inject(ActivatedRoute);

  countries = countries;

  client_id = signal<string>("");
  design_id = signal<string>("");
  client?: IClient | IProfile;
  design!: IDesign;
  newClient!: IClient;
  newDesign!: IDesign;
  newOrder!: IOrder;

  dataTypes = DataTypes;
  orders$!: Observable<IOrder[]>;
  isLoading = false;
  page = 1;
  limit = 20;
  hasMoreData = false;
  account!: IProfile; 

  ionViewWillEnter(): void {
    this.fetchOrders();
  }

  initClient() {
    return this.newClient = {
      firstname: '',
      lastname: '',
      email: '',
      countryCode: countries[38].code,
      tel: '',
      gender: ''
    };
  }

  initOrder() {
    return this.newOrder = {
      totalAmount: 0,
      dueDate: '',
      measurements: [],
      totalItems: 0,
      status: OrderStatus.PENDING,
      paymentMethod: '',
      deliveryMethod: DeliveryMethods.PICKUP,
      paid: false,
      styles: [],
      client: this.newClient?._id ?? null,
    };
  }

  initDesign() {
    return this.newDesign = {
      name: "",
      description: "",
      amount: 0,
      category: "",
      type: "",
      specifications: [],
      selections: [],
      selectedColors: [],
      percentageDiscount: [],
      offer: [],
      appliedDiscount: null,
      images: [],
      colors: [],
      catalogDisplay: false
    }
  }

  async ngOnInit() {
    const profile = await this.tokenService.getProfile();

    if(!profile) {
      return;
    }

    this.account = JSON.parse(profile);
    
    const client_id = this.ar.snapshot.queryParamMap.get('client');
    const design_id = this.ar.snapshot.queryParamMap.get('style');
    // const status = this.ar.snapshot.queryParamMap.get('status');
    const order = this.ar.snapshot.queryParamMap.get('order');

    if(client_id) {
      this.client_id.set(client_id);
      this.fetchClient(client_id);
    } else if(design_id) { 
      this.design_id.set(design_id);
      this.fetchDesign(design_id);
    } else if(order) {
      this.fetchOrder(order);
    } else {
      this.fetchOrders();
    }

    this.orders$ = this.appService.createSearchStream<IOrder>(
      this.searchSubject,
      (query) => this.orderService.searchOrders(query).pipe(
        map((res: IResponse<any>) => res.data || []),
        tap((orders) => {
          this.orders$ = of(orders);
          console.log('Fetched Orders:', this.orders$);
          this.cdr.markForCheck(); // Trigger change detection when new data arrives
        }),
        catchError((error: HttpErrorResponse) => {
          console.error('Fetch Orders Error:', error);
          this.orders$ = of([]); // Reset on error
          this.cdr.markForCheck();
          return of([]); // Return empty array to keep search stream alive
        })
      ),
      (loading) => {
        this.isLoading = loading;
        this.cdr.markForCheck(); // Trigger change detection for loading state updates
      },
      // Triggered when search bar is CLEARED (query is empty)
      () => this.orderService.fetchOrders().pipe(
        map((res: IResponse<IOrder[]>) => res.data || [])
      )
    )
    .pipe(
      shareReplay(1), // 👈 Share execution across multiple async pipe subscriptions
      tap(() => this.cdr.markForCheck()) // Force change detection on data emit
    );
  }

  fetchOrders() {
    this.orders$ = this.orderService.fetchOrders(status)
    .pipe(
      map((res: IResponse<any>) => res.data || []),
      catchError((error: HttpErrorResponse) => {
        console.error('Fetch Orders Error:', error);
        return of([]); // Return empty array on error to keep stream alive
      }),
      tap(() => {
        this.isLoading = false;
      })
    );
    this.cdr.markForCheck();
  }

  fetchOrder(order_id: string) {
    this.orderService.fetchOrder(order_id).subscribe({
      next: (response: IResponse<IOrder>) => {
        if(response.data) {
          this.client = response.data.clientRecord;
          this.openNewOrderModal(response.data);
        }
      },
      error: (error: HttpErrorResponse) => {
        console.log(error);
      }
    })
  }

  viewOrder() {
    this.router.navigate(['app/orders', ]);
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
      next: (res: IResponse<IDesign>) => {
        //console.log(res.data);
        if(res.data) {
          this.design = res.data;
        }
        this.openNewOrderModal();
        this.cdr.markForCheck();
      },
      error: (error: any) => {
        console.log(error);
      }
    })
  }

  async openNewOrderModal(order?: IOrder) {
    // console.log(this.account);
    const modal = await this.modalCtrl.create({
      // component:  CreateOrder,
      component: this.account.accountType === AccountTypes.USER ? ClientOrder : NewOrder,
      componentProps: {
        client: this.account,
        design: this.design,
        existingOrder: order
      }
    });

    this.cdr.markForCheck();
    await modal.present();
  }

  onSearchInput(event: any) {
    const value = event.target.value || '';
    this.searchSubject.next(value);
  }

  onIonInfinite(event: InfiniteScrollCustomEvent) {
    this.page += 1;

    this.fetchOrders();
    setTimeout(() => {
      event.target.complete();
    }, 500);
  }

  navigate(order_id: string) {
    this.router.navigate([`app/orders/${order_id}`]);
  }

  ngOnDestroy(): void {
    this.modalCtrl.dismiss();
  }
}
