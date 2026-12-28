import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { SettingsService } from '../services/settings.service';

export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const settings = inject(SettingsService);
    const notify = inject(NotificationService);
    await auth.ready; // inject() must happen before this await

    const role = auth.role();
    if (role && allowedRoles.includes(role)) {
      // Maintenance mode locks everyone except admins out.
      if (role !== 'admin' && await settings.isMaintenance()) {
        notify.error('The system is under maintenance. Please try again later.');
        await auth.logout();
        return false;
      }
      return true;
    }
    if (role) return router.createUrlTree([auth.homeRouteFor(role)]);
    return router.createUrlTree(['/auth/login']);
  };
};
