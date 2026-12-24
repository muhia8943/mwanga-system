import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Placeholder interceptor for when this frontend is wired to a real API.
 * Attaches a bearer token from local storage to outgoing requests, if present.
 * Currently unused since all data comes from MockDataService, but wired into
 * app.config.ts so the plumbing is ready for a backend integration.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('mwanga_mms_token');
  if (!token) {
    return next(req);
  }
  const cloned = req.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });
  return next(cloned);
};
