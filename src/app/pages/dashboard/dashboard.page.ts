import { ChangeDetectorRef, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  DashboardService,
  DashboardSummary,
  DashboardTotals,
  RecentShift,
} from '../../core/dashboard.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
})
export class DashboardPage {
  summary: DashboardSummary | null = null;
  isLoading = true;
  errorMessage = '';

  constructor(
    private readonly dashboardService: DashboardService,
    private readonly changeDetectorRef: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.loadSummary();
  }

  loadSummary() {
    this.isLoading = true;
    this.errorMessage = '';

    this.dashboardService
      .getSummary()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (summary) => {
          this.summary = summary;
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not load dashboard summary.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  get hasData() {
    return Boolean(
      this.summary &&
      (this.summary.currentMonth.totalHours > 0 ||
        this.summary.companyBreakdown.length ||
        this.summary.recentShifts.length),
    );
  }

  get summaryCards() {
    if (!this.summary) {
      return [];
    }

    return [
      {
        label: 'This week hours',
        value: `${this.formatNumber(this.summary.currentWeek.totalHours)} hrs`,
        tone: 'mint',
      },
      {
        label: 'This week earnings',
        value: this.formatMoney(this.summary.currentWeek.totalEarnings),
        tone: 'navy',
      },
      {
        label: 'This month hours',
        value: `${this.formatNumber(this.summary.currentMonth.totalHours)} hrs`,
        tone: 'soft',
      },
      {
        label: 'This month earnings',
        value: this.formatMoney(this.summary.currentMonth.totalEarnings),
        tone: 'mint',
      },
      {
        label: 'Pending amount',
        value: this.formatMoney(this.summary.currentMonth.pendingAmount),
        tone: 'amber',
      },
      {
        label: 'Paid amount',
        value: this.formatMoney(this.summary.currentMonth.paidAmount),
        tone: 'success',
      },
    ];
  }

  formatMoney(value: number) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }

  formatNumber(value: number) {
    return new Intl.NumberFormat('en-GB', {
      maximumFractionDigits: 2,
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value);
  }

  formatDate(value: string) {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  }

  trackRecentShift(_index: number, shift: RecentShift) {
    return shift.id;
  }

  trackCard(_index: number, card: { label: string }) {
    return card.label;
  }

  trackCompany(_index: number, company: { companyId: string }) {
    return company.companyId;
  }
}
