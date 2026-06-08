import { Injectable } from '@angular/core';
import { from } from 'rxjs';
import { environment } from '../../environments/environment';
import { BreakType, PaymentStatus } from './shifts.service';

export interface DashboardTotals {
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  totalEarnings: number;
  pendingAmount: number;
  paidAmount: number;
}

export interface CompanyBreakdown {
  companyId: string;
  companyName: string;
  totalHours: number;
  totalEarnings: number;
  pendingAmount: number;
  paidAmount: number;
}

export interface RecentShift {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  breakType: BreakType;
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  regularPay: number;
  overtimePay: number;
  totalPay: number;
  paymentStatus: PaymentStatus;
  companyId: string;
  companyName: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummary {
  currentWeek: DashboardTotals;
  currentMonth: DashboardTotals;
  companyBreakdown: CompanyBreakdown[];
  recentShifts: RecentShift[];
}

export interface DashboardSummaryParams {
  startDate?: string;
  endDate?: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  getSummary(params: DashboardSummaryParams = {}) {
    const query = new URLSearchParams();

    if (params.startDate) {
      query.set('startDate', params.startDate);
    }

    if (params.endDate) {
      query.set('endDate', params.endDate);
    }

    const queryString = query.toString();
    const token = localStorage.getItem('shiftpay_token');
    const url = `${environment.apiBaseUrl}${
      queryString ? `/dashboard/summary?${queryString}` : '/dashboard/summary'
    }`;

    return from(
      fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then((response) => {
        if (!response.ok) {
          throw new Error('Could not load dashboard summary');
        }

        return response.json() as Promise<DashboardSummary>;
      }),
    );
  }
}
