import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, switchMap, throwError } from 'rxjs';
import { environment } from '../../environment/environment.prod';
import { IMeasurement, IOrder, IQuote, IResponse, IUser } from '@pindder/contracts';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private http = inject(HttpClient);

  createOrder(order: IOrder): Observable<IResponse<any>> {
    return this.http.post<IResponse<any>>(`${environment.apiUrl}/orders`, order);
  }

  createUserOrder(user: IUser, order: IOrder, measurement?: IMeasurement | null) : Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/users`, user)
    .pipe(
      switchMap((res) =>
        this.http.post<any>(
          `${environment.apiUrl}/orders/user`, 
          { 
            user: res.data, 
            order: order
          }
        ),
      ),
      catchError((err) => {
        console.error('Request chain failed:', err);
        return err;
      }),
    );
  }

  fetchOrders(status?: string): Observable<IResponse<any>> {
    let params = new HttpParams()
    .set('page', 1)
    .set('limit', 10);

    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<IResponse<any>>(`${environment.apiUrl}/orders`, {params});
  }

  fetchOrder(order_id: string): Observable<IResponse<IOrder>> {
    return this.http
      .get<IResponse<IOrder>>(`${environment.apiUrl}/orders/${order_id}`)
      .pipe(
        switchMap((res) => {
          const order = res.data;
          if (!order?._id) {
            return throwError(() => new Error(`Order not found for id: ${order_id}`));
          }

          return this.fetchOrderQuotes(order._id).pipe(
            map((quotesRes) => ({
              ...res,  
              quotes: quotesRes?.data ?? [],
            }))
          );
        })
      );
  }

  fetchOrderQuotes(order_id: string): Observable<IResponse<IQuote[]>> {
    return this.http.get<IResponse<IQuote[]>>(`${environment.apiUrl}/orders/${order_id}/quotes`);
  }

  cancelOrder(order_id: string): Observable<IResponse<any>> {
    return this.http.patch<IResponse<any>>(`${environment.apiUrl}/orders/${order_id}/cancel`, {});
  }

  searchOrders(query: string) : Observable<IResponse<IOrder[]>> {
    const params = new HttpParams().set('q', query);

    return this.http.get<IResponse<IOrder[]>>(`${environment.apiUrl}/orders/search`, { params });
  }

  updateOrderStatus(order_id: string, order_status: string): Observable<IResponse<any>> {
    return this.http.patch<IResponse<any>>(`${environment.apiUrl}/orders/${order_id}`, { status: order_status });
  }

  updateOrderQuote(quote: IQuote): Observable<IResponse<IQuote>> {
    return this.http.patch<IResponse<IQuote>>(`${environment.apiUrl}/orders/${quote._id}/quotes`, quote);
  }
}
