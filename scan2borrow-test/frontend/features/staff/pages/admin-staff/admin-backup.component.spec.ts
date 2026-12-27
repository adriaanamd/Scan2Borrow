import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ApiDocsComponent } from '@app/features/staff/pages/api-docs/api-docs.component';
import {
  AdminBackupService,
  ApiDocsService,
} from '@app/features/staff/services/staff-admin.services';

describe('ApiDocsComponent (Developer page) Backup & Restore tab', () => {
  it('shows separate API Docs and Backup & Restore tabs and supports full backup lifecycle', async () => {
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

    const apiDocsMock = {
      load: vi.fn().mockResolvedValue({ ok: true, data: { openapi: '3.0.3', title: 'Scan2Borrow API', endpoints: [] } }),
      csrfToken: () => 'csrf-123',
      execute: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ApiDocsComponent],
      providers: [
        provideRouter([]),
        { provide: ApiDocsService, useValue: apiDocsMock },
        { provide: AdminBackupService, useValue: backupMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#tab-api-docs')?.textContent).toContain('API Docs');
    expect(el.querySelector('#tab-backup-restore')?.textContent).toContain('Backup & Restore');

    fixture.componentInstance.openBackupTab();
    await fixture.componentInstance.loadBackups();
    fixture.detectChanges();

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
