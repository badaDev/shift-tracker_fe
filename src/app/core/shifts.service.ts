import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { Company } from './companies.service';

export type BreakType = 'PAID' | 'UNPAID';
export type PaymentStatus = 'PENDING' | 'PAID';

export interface Shift {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  breakType: BreakType;
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
  regularPay: number | string;
  overtimePay: number | string;
  totalPay: number | string;
  paymentStatus: PaymentStatus;
  companyId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  company?: Company;
}

export interface ShiftPayload {
  companyId: string;
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  breakType: BreakType;
}

export interface ShiftFilters {
  companyId?: string;
  paymentStatus?: PaymentStatus | '';
}

@Injectable({ providedIn: 'root' })
export class ShiftsService {
  constructor(private readonly api: ApiService) {}

  getShifts(filters: ShiftFilters = {}) {
    const params = new URLSearchParams();

    if (filters.companyId) {
      params.set('companyId', filters.companyId);
    }

    if (filters.paymentStatus) {
      params.set('paymentStatus', filters.paymentStatus);
    }

    const query = params.toString();

    return this.api.get<Shift[]>(query ? `/shifts?${query}` : '/shifts');
  }

  createShift(payload: ShiftPayload) {
    return this.api.post<Shift>('/shifts', payload);
  }

  updateShift(id: string, payload: Partial<ShiftPayload>) {
    return this.api.patch<Shift>(`/shifts/${id}`, payload);
  }

  deleteShift(id: string) {
    return this.api.delete<{ deleted: boolean }>(`/shifts/${id}`);
  }

  updatePaymentStatus(id: string, paymentStatus: PaymentStatus) {
    return this.api.patch<Shift>(`/shifts/${id}/payment-status`, {
      paymentStatus,
    });
  }
}

