import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiError } from '../api/api-error';
import { SessionService } from './session.service';

export const authGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  try {
    const active = await session.load();
    if (!active?.role) {
      session.clear();
      return router.createUrlTree(['/login']);
    }
    return true;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      session.clear();
      return router.createUrlTree(['/login']);
    }
    throw error;
  }
};

export function roleGuard(allowedRoles: string[], requiredAccessProfile?: string): CanActivateFn {
  return async () => {
    const session = inject(SessionService);
    const router = inject(Router);
    try {
      const active = await session.load();
      if (!active?.role) {
        session.clear();
        return router.createUrlTree(['/login']);
      }
      const roleAllowed = allowedRoles.length === 0 || allowedRoles.includes(active.role);
      const profileAllowed = !requiredAccessProfile || active.access_profile === requiredAccessProfile;
      if (!roleAllowed || !profileAllowed) {
        return router.createUrlTree([session.homePathFor(active)]);
      }
      return true;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        session.clear();
        return router.createUrlTree(['/login']);
      }
      throw error;
    }
  };
}

export const publicOnlyGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  try {
    const active = await session.load();
    if (active?.role) {
      return router.createUrlTree([session.homePathFor(active)]);
    }
    return true;
  } catch {
    return true;
  }
};
