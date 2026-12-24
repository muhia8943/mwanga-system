import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready; // wait for the stored Supabase session to be restored
  return auth.isAuthenticated() ? true : router.createUrlTree(['/auth/login']);
};
