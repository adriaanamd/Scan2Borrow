import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { ApiPayload } from '../api/api-error';
import { BorrowerRole } from './renewal.service';

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly api = inject(ApiClient);

  list(role: BorrowerRole = 'student'): Promise<ApiPayload> {
    const scope = role === 'teacher' ? 'teacher' : 'student';
    return this.api.get(`/scan2borrow/api/${scope}/holds`);
  }

  join(role: BorrowerRole, titleId: number | string): Promise<ApiPayload> {
    const scope = role === 'teacher' ? 'teacher' : 'student';
    return this.api.post(`/scan2borrow/api/${scope}/holds`, { title_id: Number(titleId) });
  }

  action(role: BorrowerRole, holdId: number | string, action: string): Promise<ApiPayload> {
    const scope = role === 'teacher' ? 'teacher' : 'student';
    return this.api.post(`/scan2borrow/api/${scope}/holds/action`, {
      hold_id: Number(holdId),
      action,
    });
  }
}
