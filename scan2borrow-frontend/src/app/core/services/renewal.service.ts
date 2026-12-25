import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { ApiPayload } from '../api/api-error';

export type BorrowerRole = 'student' | 'teacher';

@Injectable({ providedIn: 'root' })
export class RenewalService {
  private readonly api = inject(ApiClient);

  list(role: BorrowerRole = 'student'): Promise<ApiPayload> {
    const scope = role === 'teacher' ? 'teacher' : 'student';
    return this.api.get(`/scan2borrow/api/${scope}/renewals`);
  }

  request(role: BorrowerRole, loanId: number | string, reason = ''): Promise<ApiPayload> {
    const scope = role === 'teacher' ? 'teacher' : 'student';
    return this.api.post(`/scan2borrow/api/${scope}/renewals`, {
      loan_id: Number(loanId),
      reason,
    });
  }
}
