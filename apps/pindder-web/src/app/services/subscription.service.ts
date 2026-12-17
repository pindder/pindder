import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { IPayment, IPlan, IResponse } from '@pindder/contracts';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment.prod';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SubscriptionService {
  private httpService = inject(HttpClient);
  
  getUserSubscription(user_id: string): Observable<IResponse<any>> {
    return this.httpService.get<IResponse<any>>(`${environment.apiUrl}/subscription/${user_id}`);
  }

  fetchPlans(): Observable<IResponse<IPlan[]>> {
    return this.httpService.get<IResponse<IPlan[]>>(`${environment.apiUrl}/plans`);
  }

  subscribe(paymentObj: IPayment): Observable<IResponse<any>> {
    return this.httpService.post<IResponse<any>>(`${environment.apiUrl}/subscription/init`, paymentObj);
  }

  async initiateSubscription(product_id: string, ) {
    return await firstValueFrom(this.httpService.post(`${environment.apiUrl}/payment/stripe/subscribe/${product_id}`, {}));
  }

  async cancelSubscription(sub_id: string) {
    return await firstValueFrom(this.httpService.get(`${environment.apiUrl}/payment/stripe/subscription/${sub_id}/cancel`));
  }
}
