import { Component, computed, input } from '@angular/core';
import {
  BorrowingActivityPoint,
  CategoryBorrowingActivity,
  LoanStatusBreakdown,
  NamedCount,
} from '../models/staff.models';

const OVERVIEW_PALETTE = ['#075985', '#1e6fa8', '#d4a72c', '#5c7186', '#2f855a', '#0b3b60'];

function nonNegativeInt(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
}

@Component({
  selector: 'app-overview-activity-chart',
  template: `
    @if (total() === 0 || points().length === 0) {
      <div class="overview-empty">No borrowing activity recorded.</div>
    } @else {
      <svg
        class="overview-line-chart"
        viewBox="0 0 720 240"
        role="img"
        [attr.aria-label]="ariaLabel()"
      >
        @for (tick of gridTicks(); track tick.ratio) {
          <line class="overview-line-grid" [attr.x1]="padding.left" [attr.x2]="width - padding.right" [attr.y1]="tick.y" [attr.y2]="tick.y" />
          <text class="overview-line-label" [attr.x]="padding.left - 8" [attr.y]="tick.y + 4" text-anchor="end">{{ tick.value }}</text>
        }
        <line class="overview-line-axis" [attr.x1]="padding.left" [attr.x2]="width - padding.right" [attr.y1]="axisY" [attr.y2]="axisY" />
        <path class="overview-line-path" [attr.d]="pathD()" />
        @for (point of points(); track $index) {
          <circle class="overview-line-point" [attr.cx]="point.x" [attr.cy]="point.y" r="3.5" />
          <text class="overview-line-value" [attr.x]="point.x" [attr.y]="point.valueY" text-anchor="middle">{{ point.count }}</text>
          <text class="overview-line-label" [attr.x]="point.x" [attr.y]="height - 10" text-anchor="middle">{{ point.label }}</text>
        }
      </svg>
    }
  `,
})
export class OverviewActivityChartComponent {
  readonly activity = input<BorrowingActivityPoint[]>([]);
  readonly width = 720;
  readonly height = 240;
  readonly padding = { top: 18, right: 16, bottom: 34, left: 32 };
  readonly plotWidth = this.width - this.padding.left - this.padding.right;
  readonly plotHeight = this.height - this.padding.top - this.padding.bottom;
  readonly axisY = this.padding.top + this.plotHeight;

  readonly rows = computed(() =>
    (this.activity() || []).slice(0, 12).map((row) => ({
      label: String(row.label || row.month || ''),
      count: nonNegativeInt(row.count),
    })),
  );

  readonly total = computed(() => this.rows().reduce((sum, row) => sum + row.count, 0));
  readonly maximum = computed(() => Math.max(1, ...this.rows().map((row) => row.count)));

  readonly points = computed(() => {
    const rows = this.rows();
    const max = this.maximum();
    const xStep = rows.length > 1 ? this.plotWidth / (rows.length - 1) : this.plotWidth;
    return rows.map((row, index) => {
      const x = this.padding.left + index * xStep;
      const y = this.padding.top + this.plotHeight - (row.count / max) * this.plotHeight;
      return { ...row, x, y, valueY: Math.max(12, y - 10) };
    });
  });

  readonly gridTicks = computed(() => {
    const max = this.maximum();
    return [0, 0.5, 1].map((ratio) => ({
      ratio,
      y: this.padding.top + this.plotHeight - ratio * this.plotHeight,
      value: Math.round(max * ratio),
    }));
  });

  readonly pathD = computed(() =>
    this.points()
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' '),
  );

  readonly ariaLabel = computed(
    () => `Borrowing activity: ${this.rows().map((row) => `${row.label} ${row.count}`).join(', ')}`,
  );
}

@Component({
  selector: 'app-overview-category-trend-chart',
  template: `
    @if (months().length === 0 || seriesList().length === 0) {
      <div class="overview-empty">No category activity recorded.</div>
    } @else {
      <svg
        class="overview-line-chart"
        viewBox="0 0 720 240"
        role="img"
        [attr.aria-label]="ariaLabel()"
      >
        @for (tick of gridTicks(); track tick.ratio) {
          <line class="overview-line-grid" [attr.x1]="padding.left" [attr.x2]="width - padding.right" [attr.y1]="tick.y" [attr.y2]="tick.y" />
          <text class="overview-line-label" [attr.x]="padding.left - 8" [attr.y]="tick.y + 4" text-anchor="end">{{ tick.value }}</text>
        }
        <line class="overview-line-axis" [attr.x1]="padding.left" [attr.x2]="width - padding.right" [attr.y1]="axisY" [attr.y2]="axisY" />
        @for (entry of seriesList(); track entry.name) {
          <path class="overview-line-path" [attr.d]="entry.pathD" [attr.stroke]="entry.color" />
          @for (point of entry.points; track $index) {
            <circle class="overview-line-point" [attr.cx]="point.x" [attr.cy]="point.y" r="3" [attr.stroke]="entry.color" />
          }
          <line [attr.x1]="entry.legendX1" [attr.x2]="entry.legendX2" [attr.y1]="entry.legendLineY" [attr.y2]="entry.legendLineY" [attr.stroke]="entry.color" stroke-width="2.5" />
          <text class="overview-line-label" [attr.x]="entry.legendTextX" [attr.y]="entry.legendTextY">{{ entry.name }}</text>
        }
        @for (month of monthLabels(); track $index) {
          <text class="overview-line-label" [attr.x]="month.x" [attr.y]="height - 10" text-anchor="middle">{{ month.label }}</text>
        }
      </svg>
    }
  `,
})
export class OverviewCategoryTrendChartComponent {
  readonly trend = input<CategoryBorrowingActivity>({});
  readonly width = 720;
  readonly height = 240;
  readonly padding = { top: 42, right: 16, bottom: 32, left: 32 };
  readonly plotWidth = this.width - this.padding.left - this.padding.right;
  readonly plotHeight = this.height - this.padding.top - this.padding.bottom;
  readonly axisY = this.padding.top + this.plotHeight;

  readonly months = computed(() =>
    Array.isArray(this.trend()?.months) ? this.trend().months!.slice(0, 12) : [],
  );

  private readonly rawSeries = computed(() => {
    const months = this.months();
    const raw = Array.isArray(this.trend()?.series) ? this.trend().series! : [];
    return raw
      .slice(0, 6)
      .map((entry, index) => ({
        name: String(entry.name || 'Uncategorized'),
        color: OVERVIEW_PALETTE[index % OVERVIEW_PALETTE.length],
        counts: months.map((_, monthIndex) => nonNegativeInt(entry.counts?.[monthIndex])),
      }))
      .filter((entry) => entry.counts.some((count) => count > 0));
  });

  readonly maximum = computed(() =>
    Math.max(1, ...this.rawSeries().flatMap((entry) => entry.counts)),
  );

  readonly xStep = computed(() => {
    const len = this.months().length;
    return len > 1 ? this.plotWidth / (len - 1) : this.plotWidth;
  });

  readonly gridTicks = computed(() => {
    const max = this.maximum();
    return [0, 0.5, 1].map((ratio) => ({
      ratio,
      y: this.padding.top + this.plotHeight - ratio * this.plotHeight,
      value: Math.round(max * ratio),
    }));
  });

  readonly seriesList = computed(() => {
    const max = this.maximum();
    const step = this.xStep();
    return this.rawSeries().map((entry, seriesIndex) => {
      const points = entry.counts.map((count, monthIndex) => ({
        x: this.padding.left + monthIndex * step,
        y: this.padding.top + this.plotHeight - (count / max) * this.plotHeight,
      }));
      const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      const col = seriesIndex % 3;
      const row = Math.floor(seriesIndex / 3);
      return {
        ...entry,
        points,
        pathD,
        legendX1: this.padding.left + col * 220,
        legendX2: this.padding.left + 14 + col * 220,
        legendTextX: this.padding.left + 20 + col * 220,
        legendLineY: 15 + row * 18,
        legendTextY: 19 + row * 18,
      };
    });
  });

  readonly monthLabels = computed(() => {
    const step = this.xStep();
    return this.months().map((month, index) => ({
      x: this.padding.left + index * step,
      label: String(month.label || month.month || ''),
    }));
  });

  readonly ariaLabel = computed(
    () => `Categories borrowed over time: ${this.rawSeries().map((entry) => entry.name).join(', ')}`,
  );
}

@Component({
  selector: 'app-overview-status-ring',
  template: `
    <div class="overview-status-layout">
      @if (total() === 0) {
        <div
          id="overview-status-ring"
          class="overview-status-ring overview-status-chart overview-empty"
          role="img"
          aria-label="Current library status"
        >
          No current status data.
        </div>
      } @else {
        <div
          id="overview-status-ring"
          class="overview-status-ring overview-status-chart"
          role="img"
          [style.background]="gradient()"
          [attr.aria-label]="ariaLabel()"
        ></div>
      }
      <div id="overview-status-legend" class="overview-status-legend">
        @if (total() > 0) {
          @for (entry of entries(); track entry.key) {
            <div class="overview-status-item">
              <span class="overview-status-swatch" [style.--status-color]="entry.color" aria-hidden="true"></span>
              <span class="overview-status-name">{{ entry.label }}</span>
              <span class="overview-status-count">{{ entry.count }}</span>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class OverviewStatusRingComponent {
  readonly status = input<LoanStatusBreakdown>({});

  readonly entries = computed(() => {
    const current = this.status() || {};
    return [
      { key: 'available', label: 'Available', color: '#075985', count: nonNegativeInt(current.available) },
      { key: 'borrowed', label: 'Borrowed', color: '#1e6fa8', count: nonNegativeInt(current.borrowed) },
      { key: 'overdue', label: 'Overdue', color: '#d4a72c', count: nonNegativeInt(current.overdue) },
      { key: 'pending', label: 'Pending', color: '#b42318', count: nonNegativeInt(current.pending) },
    ];
  });

  readonly total = computed(() => this.entries().reduce((sum, entry) => sum + entry.count, 0));

  readonly gradient = computed(() => {
    const total = this.total();
    if (total === 0) return '';
    let cursor = 0;
    const segments = this.entries().map((entry) => {
      const end = cursor + (entry.count / total) * 360;
      const seg = `${entry.color} ${cursor}deg ${end}deg`;
      cursor = end;
      return seg;
    });
    return `conic-gradient(${segments.join(', ')})`;
  });

  readonly ariaLabel = computed(
    () => `Current status: ${this.entries().map((entry) => `${entry.label} ${entry.count}`).join(', ')}`,
  );
}

@Component({
  selector: 'app-overview-categories-ring',
  template: `
    <div class="overview-category-layout">
      @if (total() === 0) {
        <div
          id="overview-categories"
          class="overview-categories-chart overview-empty"
          role="img"
          aria-label="Book categories in the library"
        >
          No category data.
        </div>
      } @else {
        <div
          id="overview-categories"
          class="overview-categories-chart"
          role="img"
          [style.background]="gradient()"
          [attr.aria-label]="ariaLabel()"
        ></div>
      }
      <div id="overview-categories-legend" class="overview-chart-legend">
        @if (total() > 0) {
          @for (entry of entries(); track entry.name) {
            <div class="overview-chart-legend-item">
              <span class="overview-chart-swatch" [style.--status-color]="entry.color" aria-hidden="true"></span>
              <span class="overview-chart-name">{{ entry.name }}</span>
              <span class="overview-chart-count">{{ entry.count }}</span>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class OverviewCategoriesRingComponent {
  readonly categories = input<NamedCount[]>([]);

  readonly entries = computed(() =>
    (this.categories() || [])
      .map((entry, index) => ({
        name: String(entry.name || 'Uncategorized'),
        count: nonNegativeInt(entry.count),
        color: OVERVIEW_PALETTE[index % OVERVIEW_PALETTE.length],
      }))
      .filter((entry) => entry.count > 0),
  );

  readonly total = computed(() => this.entries().reduce((sum, entry) => sum + entry.count, 0));

  readonly gradient = computed(() => {
    const total = this.total();
    if (total === 0) return '';
    let cursor = 0;
    const segments = this.entries().map((entry) => {
      const end = cursor + (entry.count / total) * 360;
      const seg = `${entry.color} ${cursor}deg ${end}deg`;
      cursor = end;
      return seg;
    });
    return `conic-gradient(${segments.join(', ')})`;
  });

  readonly ariaLabel = computed(
    () => `Book categories: ${this.entries().map((entry) => `${entry.name} ${entry.count}`).join(', ')}`,
  );
}
