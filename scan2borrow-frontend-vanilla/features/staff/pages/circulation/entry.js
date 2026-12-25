import { createPageContext } from '../../../../app/bootstrap/page-context.js';
import { StaffCirculationService } from '../../services/staff-circulation.service.js';
import { StaffBookReportService } from '../../services/book-report.service.js';
import { CirculationPage } from './circulation.page.js';

export function boot(document = globalThis.document, window = globalThis.window) {
  const context = createPageContext({ document, window });
  const service = new StaffCirculationService({ api: context.api });
  const reportService = new StaffBookReportService({ api: context.api });
  return new CirculationPage(document, { service, reportService, document, window }).start();
}

if (typeof document !== 'undefined') boot();
