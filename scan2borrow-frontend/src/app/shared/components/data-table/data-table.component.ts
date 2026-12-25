import { Component, input } from '@angular/core';

export interface DataTableColumn {
  key: string;
  label: string;
  className?: string;
}

@Component({
  selector: 'app-data-table',
  template: `
    <div class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <thead>
          <tr>
            @for (col of columns(); track col.key) {
              <th [class]="col.className || ''">{{ col.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @if (rows().length === 0) {
            <tr>
              <td [attr.colspan]="columns().length || 1" class="text-center text-muted py-4">
                {{ emptyMessage() }}
              </td>
            </tr>
          } @else {
            @for (row of rows(); track $index) {
              <tr>
                @for (col of columns(); track col.key) {
                  <td [class]="col.className || ''">{{ cellValue(row, col.key) }}</td>
                }
              </tr>
            }
          }
        </tbody>
      </table>
    </div>
  `,
})
export class DataTableComponent {
  readonly columns = input<DataTableColumn[]>([]);
  readonly rows = input<Record<string, unknown>[]>([]);
  readonly emptyMessage = input<string>('No results found.');

  cellValue(row: Record<string, unknown>, key: string): string {
    const value = row[key];
    return value === null || value === undefined ? '' : String(value);
  }
}
