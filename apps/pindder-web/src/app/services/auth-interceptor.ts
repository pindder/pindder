import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { inject } from '@angular/core';
import { TokenService } from './token.service';
// import { SseService } from './sse.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const tokenService = inject(TokenService);
  // const sseService = inject(SseService);

  // Check if the request is going to Cloudinary or any third-party service
  if (req.url.includes('api.cloudinary.com')) {
    // Pass the request through WITHOUT attaching the Bearer token
    return next(req);
  }

  let targetUrl = req.url;
  if (Capacitor.getPlatform() === 'android') {
    targetUrl = targetUrl
      .replace('//localhost:4000', '//10.0.2.2:4000')
      .replace('//127.0.0.1:4000', '//10.0.2.2:4000');
  }

  const reqToForward = targetUrl !== req.url ? req.clone({ url: targetUrl }) : req;

  return from(
    Preferences.get({ key: 'access_token' })
  ).pipe(
    switchMap(({ value }) => {
      if (!value) {
        return next(reqToForward);
      }

      const authReq = reqToForward.clone({
        setHeaders: {
          authorization: `Bearer ${value}`
        }
      });

      return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
          // console.log(error);
          if (error.status === 401) {
            // 1. Clear stored auth token(s)
            tokenService.clearToken()
            // sseService.disconnectAllEventSources();

            // 2. Avoid redirect loops if already on the login page
            if (!router.url.startsWith('/auth')) {
              void router.navigate(['/auth'], { replaceUrl: true });
            }
          }

          return throwError(() => error);
        })
      );
    })
  );
};
