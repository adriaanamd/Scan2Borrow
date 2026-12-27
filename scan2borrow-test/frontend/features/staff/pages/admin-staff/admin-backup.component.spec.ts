import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import {
  AdminBackupService,
  AdminStaffService,
  ProfileChangeRequestService,
} from '@app/features/staff/services/staff-admin.services';
import { AdminStaffComponent } from '@app/features/staff/pages/admin-staff/admin-staff.component';

describe('AdminStaffComponent Backup & Restore tab', () => {
  it('lists, creates, downloads, restores, and displays verification summary', async () => {
    const sampleBackup = {
      id: 'backup-20261227-120000-abcd1234',
      filename: 'backup-20261227-120000-abcd1234.json',
      created_at: '2026-12-27T12:00:00Z',
      created_by: 4,
      size_bytes: 512,
      checksum: 'a'.repeat(64),
      total_rows: 11,
      table_count: 3,
    };

    const backupMock = {
      list: vi.fn().mockResolvedValue({ ok: true, data: { backups: [sampleBackup] } }),
      create: vi.fn().mockResolvedValue({ ok: true, message: 'Backup created successfully.', data: { backup: sampleBackup } }),
      downloadUrl: vi.fn((id: string) => `/scan2borrow/api/admin/backups/download?id=${id}`),
      restoreById: vi.fn().mockResolvedValue({
        ok: true,
        message: 'Backup restored and verified successfully.',
        data: {
          restored_tables: 3,
          restored_rows: 11,
          row_counts: { users: 6, books: 3, courses: 2 },
          checksum: 'a'.repeat(64),
          verified: true,
        },
      }),
      restoreFromJson: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AdminStaffComponent],
      providers: [
        provideRouter([]),
        { provide: AdminStaffService, useValue: { list: vi.fn().mockResolvedValue({ ok: true, data: {} }), courses: vi.fn().mockResolvedValue({ ok: true, data: {} }) } },
        { provide: ProfileChangeRequestService, useValue: { list: vi.fn().mockResolvedValue({ ok: true, data: {} }) } },
        { provide: AdminBackupService, useValue: backupMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminStaffComponent);
    fixture.componentInstance.openBackupTab();
    await fixture.componentInstance.loadBackups();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Database Backup & Restore');
    expect(el.textContent).toContain(sampleBackup.filename);
    expect(backupMock.downloadUrl).toHaveBeenCalledWith(sampleBackup.id);

    await fixture.componentInstance.createBackup();
    expect(backupMock.create).toHaveBeenCalledTimes(1);

    await fixture.componentInstance.restoreBackup(sampleBackup.id);
    fixture.detectChanges();

    expect(el.querySelector('#backup-restore-verification')?.textContent).toContain('Restore verified');
    expect(el.querySelector('#backup-verified-checksum')?.textContent).toBe('a'.repeat(64));
  });
});
