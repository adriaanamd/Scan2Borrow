import { TestBed } from '@angular/core/testing';
import { ApiClient } from '@app/core/api/api-client';
import { AuthService } from '@app/features/auth/services/auth.service';

describe('AuthService', () => {
  let apiMock: { get: ReturnType<typeof vi.fn>; post: ReturnType<typeof vi.fn> };
  let service: AuthService;

  beforeEach(() => {
    apiMock = { get: vi.fn(), post: vi.fn() };
    TestBed.configureTestingModule({
      providers: [AuthService, { provide: ApiClient, useValue: apiMock }],
    });
    service = TestBed.inject(AuthService);
  });

  it('posts to all borrower, staff, registration, and OTP auth endpoints', async () => {
    const body = { barcode: '123' };
    await service.loginBorrower(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/borrower/login', body);

    await service.loginStaff(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/staff/login', body);

    await service.register(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/register', body);

    await service.verifyOtp(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/otp', body);

    await service.resendOtp(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/otp/resend', body);

    await service.registerGuest(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/guest/register', body);

    await service.verifyGuestOtp(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/guest/otp', body);

    await service.resendGuestOtp(body);
    expect(apiMock.post).toHaveBeenCalledWith('/scan2borrow/api/auth/guest/otp/resend', body);

    await service.courses();
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/courses');
  });
});
