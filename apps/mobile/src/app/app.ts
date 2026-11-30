import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
// import { NxWelcome } from './nx-welcome';
import { IonRouterOutlet, IonApp } from "@ionic/angular";
// import { SplashScreen } from '@capacitor/splash-screen';
// import { LocalNotifications } from '@capacitor/local-notifications';
// import { Stripe } from '@capacitor-community/stripe';
// import { environment } from '../environments/environment.production';

@Component({
  imports: [IonApp, RouterModule, IonRouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit{
  protected title = 'mobile';
  // private router = inject(Router);

  async ngOnInit() {
    // try {
    //   await Stripe.initialize({
    //     publishableKey: environment.stripe_pk,
    //   });
    // } catch (err) {
    //   console.error('Stripe initialization failed:', err);
    // }

    // try {
    //   await SplashScreen.hide();
    // } catch (err) {
    //   console.error('SplashScreen.hide failed:', err);
    // }

    // try {
    //   // 1. Request notification permission from the user
    //   const permission = await LocalNotifications.requestPermissions();
    //   if (permission.display !== 'granted') {
    //     console.warn('User denied notification permissions!');
    //   }

    //   // 2. Listen for when the user TAPS the notification banner
    //   await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    //     const route = event.notification.extra?.route;
        
    //     if (route) {
    //       // Automatically route the user inside the app!
    //       this.router.navigateByUrl(route);
    //     }
    //   });
    // } catch (err) {
    //   console.error('LocalNotifications setup failed:', err);
    // }
    return;
  }
}
