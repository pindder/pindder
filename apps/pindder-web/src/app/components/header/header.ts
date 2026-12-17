import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon, IonButton } from '@ionic/angular';

@Component({
  selector: 'app-header',
  imports: [RouterLink, IonIcon, IonButton],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
