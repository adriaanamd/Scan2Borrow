import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../../core/api/api-client';
import { ApiPayload } from '../../../core/api/api-error';

export type AuthBody = FormData | Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClient);

  loginBorrower(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/borrower/login', body);
  }

  loginStaff(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/staff/login', body);
  }

  register(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/register', body);
  }

  verifyOtp(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/otp', body);
  }

  resendOtp(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/otp/resend', body);
  }

  registerGuest(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/guest/register', body);
  }

  verifyGuestOtp(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/guest/otp', body);
  }

  resendGuestOtp(body: AuthBody): Promise<ApiPayload> {
    return this.api.post('/scan2borrow/api/auth/guest/otp/resend', body);
  }

  courses(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/courses');
  }
}
