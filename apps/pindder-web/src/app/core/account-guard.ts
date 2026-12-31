import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { TokenService } from '../services/token.service';
import { AccountTypes } from '@pindder/contracts';

export const accountGuard: CanActivateFn = async (route, state) => {
  const tokenService = inject(TokenService);

  const role = await tokenService.getPreferenceValue('accountType')

  if (role === AccountTypes.USER) {
    return true;
  }

  return false;
};
