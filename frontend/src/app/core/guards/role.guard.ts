import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { AuthService } from '../services/auth.service';

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ready;

    const role = auth.role();
    if (role && allowedRoles.includes(role)) return true;
    if (role) return router.createUrlTree([auth.homeRouteFor(role)]);
    return router.createUrlTree(['/auth/login']);
  };
};
