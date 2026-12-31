import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { /* DataTypes,*/ IBankDetail, IColors, IProfile, IResponse } from '@pindder/contracts';
import { catchError, debounceTime, distinctUntilChanged, finalize, firstValueFrom, Observable, of, Subject, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import GLightbox from 'glightbox';
import { TokenService } from './token.service';

type GLightboxInstance = ReturnType<typeof GLightbox>;

@Injectable({
  providedIn: 'root',
})
export class AppService {
  private http = inject(HttpClient);
  private lightbox?: GLightboxInstance;
  private tokenService = inject(TokenService);
  
  toastCtrl = inject(ToastController);

  profile!: IProfile;

  /**
   * Creates a reusable, debounced search stream for ANY API request function.
   * 
   * @param searchSubject The Subject receiving raw search inputs
   * @param apiFetcher Callback returning an Observable HTTP request for a query
   * @param setLoading Callback to update loading status in caller component/service
   * @param debounceMs Delay in milliseconds (default 500ms)
   */
  createSearchStream<T>(
    searchSubject: Subject<string>,
    apiFetcher: (query: string) => Observable<T[]>,
    setLoading: (isLoading: boolean) => void,
    defaultFetcher?: () => Observable<T[]>,
    debounceMs = 500
  ): Observable<T[]> {
    return searchSubject.pipe(
      debounceTime(debounceMs),
      distinctUntilChanged(),
      switchMap((query) => {
        const trimmedQuery = (query || '').trim();

        if (!trimmedQuery) {
          setLoading(false);
          return of([]);
        }

        // 1. Turn loading ON before making the HTTP call
        setLoading(true);

        // 2. If query is cleared/empty and a default fetcher exists, load default list
        if (!trimmedQuery) {
          if (defaultFetcher) {
            return defaultFetcher().pipe(
              catchError((error) => {
                console.error('Default Fetch Error:', error);
                return of([]);
              }),
              finalize(() => setLoading(false))
            );
          }
          // If no default fetcher provided, return empty list
          setLoading(false);
          return of([]);
        }

        // 3. Wrap inner API fetcher with finalize()
        return apiFetcher(trimmedQuery).pipe(
          catchError((error: HttpErrorResponse) => {
            console.error('Search Stream API Error:', error);
            return of([]); // Return empty array to keep stream alive
          }),
          finalize(() => {
            // 4. Guaranteed to run on success, error, OR switchMap cancellation!
            setLoading(false);
          })
        );
      })
    );
  }

  async syncProfile() {
    const profile = await this.tokenService.getProfile();

    if(profile) {
      this.profile = JSON.parse(profile);
    }

    return;
  }

  async getProfile() {
    if(this.profile) {
      return this.profile;
    }

    await this.syncProfile();
    return this.profile;
  }

  async getAccessToken() {
    return await this.tokenService.getToken() ??  null;
  }

  openGallery(urls: string[], startIndex = 0): void {
    this.lightbox?.destroy();

    const elements = urls.map((href) => ({
      href,
      type: 'image' as const,
    }));

    this.lightbox = GLightbox({
      elements: elements as never,
      touchNavigation: true,
      loop: false,
      zoomable: true,
    });

    this.lightbox.openAt(startIndex);
  }

  loadCountries(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/countries`);
  }

  // Generate payment idempotency key
  generateKey(): string {
    return 'pay_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  }

  async stripeCheckoutSession(transactionType: string, itemId: string) {
    return await firstValueFrom(this.http.post(`${environment.apiUrl}/payment/stripe/checkout?transaction_type=${transactionType}&item_id=${itemId}`, {}));
  }

  async flwCheckout(order_id: string) {
    return await firstValueFrom(this.http.post(`${environment.apiUrl}/payment/flw/checkout?order_id=${order_id}`, {}))
  }

  getTransactions(user_id: string): Observable<IResponse<any>> { 
    return this.http.get<IResponse<any>>(`${environment.apiUrl}/payment/flw/transactions/${user_id}`);
  }

  async manageStripeAccount() {
    return await firstValueFrom(this.http.get<string>(`${environment.apiUrl}/payment/stripe/account`));
  }

  async verifyPaymentOnBackend(reference: string) {
    return await firstValueFrom(
      this.http.get(`${environment.apiUrl}/paystack/verify/${reference}`),
    );
  }

  fetchColors(): Observable<IResponse<IColors[]>> {
    return this.http.get<IResponse<IColors[]>>(`${environment.apiUrl}/colors`);
  }

  createNewPayoutDetail(data: IBankDetail): Observable<IResponse<IBankDetail>> {
    return this.http.post<IResponse<IBankDetail>>(`${environment.apiUrl}/banks`, data);
  }

  updatePayoutDetail(data: IBankDetail): Observable<IResponse<IBankDetail>> {
    return this.http.patch<IResponse<IBankDetail>>(`${environment.apiUrl}/banks/${data._id}`, data);
  }

  deletePayoutDetail(bankDetail_id: string): Observable<IResponse<IBankDetail>> {
    return this.http.delete<IResponse<IBankDetail>>(`${environment.apiUrl}/banks/${bankDetail_id}`);
  }

  fetchPayoutDetails(): Observable<IResponse<IBankDetail[]>> {
    return this.http.get<IResponse<IBankDetail[]>>(`${environment.apiUrl}/banks/search`);
  }

  fetchPayoutDetail(): Observable<IResponse<IBankDetail[]>> {
    return this.http.get<IResponse<IBankDetail[]>>(`${environment.apiUrl}/banks/search`);
  }

  fetchBanks(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/payment/flw/banks`);
  }

  deleteBankDetail(id: string): Observable<IResponse<any>> {
    return this.http.delete<IResponse<any>>(`${environment.apiUrl}/banks/${id}`);
  }

  getReferrals(): Observable<IResponse<any>> {
    return this.http.get<IResponse<any>>(`${environment.apiUrl}/referrals`);
  }

  deleteAccount(): Observable<IResponse<any>> {
    return this.http.get<IResponse<any>>(`${environment.apiUrl}/auth/`);
  }

  logout(): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/auth/logout`);
  }
}
