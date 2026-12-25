import { Component, computed, input } from '@angular/core';

export interface ChartDatum {
  label: string;
  value: number;
}

@Component({
  selector: 'app-overview-chart',
  template: `
    <div class="overview-chart">
      @for (point of series(); track point.label) {
        <div class="overview-chart__row mb-2">
          <div class="d-flex justify-content-between small mb-1">
            <span>{{ point.label }}</span>
            <strong>{{ point.value }}</strong>
          </div>
          <div class="progress" style="height: 8px">
            <div class="progress-bar" [style.width.%]="percent(point.value)"></div>
          </div>
        </div>
      }
    </div>
  `,
})
export class OverviewChartComponent {
  readonly series = input<ChartDatum[]>([]);
  readonly max = computed(() => Math.max(1, ...this.series().map((p) => Number(p.value) || 0)));

  percent(value: number): number {
    return Math.round(((Number(value) || 0) / this.max()) * 100);
  }
}
