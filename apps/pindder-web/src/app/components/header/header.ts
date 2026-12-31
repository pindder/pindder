import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonIcon, IonButton } from '@ionic/angular';
import { AccountTypes } from '@pindder/contracts';

@Component({
  selector: 'app-header',
  imports: [RouterLink, IonIcon, IonButton],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly mobileMenuOpen = signal(false);
  private router = inject(Router);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  gotoSignIn() {
    this.router.navigate([`auth/login`], {
      queryParams: {
        type: AccountTypes.USER
      }
    });
  }
}
