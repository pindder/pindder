import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { IAddress, IBrand, IResponse } from '@pindder/contracts';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment.prod';

@Injectable({
  providedIn: 'root',
})
export class BrandService {
  private http = inject(HttpClient);

  createBrand(brand: IBrand): Observable<IResponse<IBrand>> {
    return this.http.post<IResponse<IBrand>>(`${environment.apiUrl}/brands`, brand);
  }

  createAddress(address: IAddress): Observable<IResponse<IAddress>> {
    return this.http.post<IResponse<IAddress>>(`${environment.apiUrl}/address`, address);
  }

  updateBrand(brand: IBrand): Observable<IResponse<IBrand>> {
    return this.http.patch<IResponse<IBrand>>(`${environment.apiUrl}/brands/${brand._id}`, brand);
  }

  updateAddress(address: IAddress): Observable<IResponse<IAddress>> {
    return this.http.patch<IResponse<IAddress>>(`${environment.apiUrl}/brands/${address._id}`, address);
  }

  getBrand(tailor_id: string): Observable<IResponse<IBrand>> {
    return this.http.get<IResponse<IBrand>>(`${environment.apiUrl}/brands/${tailor_id}`);
  }

  getBrands(): Observable<IResponse<IBrand[]>> {
    return this.http.get<IResponse<IBrand[]>>(`${environment.apiUrl}/brands`);
  }

  getAddresses(tailor_id: string): Observable<IResponse<IAddress[]>> {
    return this.http.get<IResponse<IAddress[]>>(`${environment.apiUrl}/address/${tailor_id}`);
  }

  deleteAddress(address_id: string): Observable<IResponse<unknown>> {
    return this.http.delete<IResponse<unknown>>(`${environment.apiUrl}/address/${address_id}`);
  }
}
