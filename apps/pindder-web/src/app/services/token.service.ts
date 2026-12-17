import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { IProfile } from '@pindder/contracts';

@Injectable({
  providedIn: 'root',
})
export class TokenService {
  private readonly TOKEN_KEY = 'access_token';

  async setPreferenceValue(key: string, val: string): Promise<void> {
    await Preferences.set({
      key: key,
      value: val
    });
  }

  async setToken(token: string): Promise<void> {
    await Preferences.set({
      key: this.TOKEN_KEY,
      value: token,
    });
  }

  async getToken(): Promise<string | null> {
    const { value } = await Preferences.get({
      key: this.TOKEN_KEY,
    });

    return value;
  }

  async getProfile() {
    const { value } = await Preferences.get({
      key: 'account'
    });

    return value;
  }

  async setProfile(profile: IProfile) {
    return;
  }

  async updateProfilePreference(data: any): Promise<void> {
    const profile = await this.getProfile();

    if(!profile) {
      await Preferences.set({
        key: 'account',
        value: JSON.stringify(data)
      });

      return;
    }

    const update = { ...JSON.parse(profile), ...data };
    await Preferences.set({
      key: 'account',
      value: JSON.stringify(update)
    });
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();

    return !!token;
  }

  async removeToken() {
    await Preferences.remove({
      key: this.TOKEN_KEY,
    });
  }

  async getPreferenceValue(key: string) {
    const { value } = await Preferences.get({
      key: key
    });

    return value;
  }

  async clearToken() {
    await Preferences.clear();
  }
}
