import { Component, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IonRouterOutlet, IonApp } from "@ionic/angular";
import { TokenService } from './services/token.service';
import { IProfile } from '@pindder/contracts';
import { SseService } from './services/sse.service';
import { AppService } from './services/app.service';

@Component({
  imports: [RouterModule, IonApp, IonRouterOutlet ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit{
  protected title = 'pindder-web';

  private appService = inject(AppService);
  private tokenService = inject(TokenService);
  private sseService = inject(SseService);

  user_profile!: IProfile;

  async ngOnInit() {
    await this.appService.initIDB();
    await this.loadProfile();
  }

  async loadProfile() {
    const profile = await this.tokenService.getProfile();
    if(profile) {
      this.user_profile = JSON.parse(profile);

      if(!this.user_profile._id) {
        return;
      }

      this.sseService.connectToNotificationStream(this.user_profile._id)
      this.sseService.connectProfileUpdateStream(this.user_profile._id);
    }

    return;
  }
}
