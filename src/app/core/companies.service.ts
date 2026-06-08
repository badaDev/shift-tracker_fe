import { Injectable } from '@angular/core';
import { ApiService } from './api.service';

export interface Company {
  id: string;
  name: string;
  hourlyRate: number | string;
  overtimeRate: number | string;
  overtimeThresholdHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyPayload {
  name: string;
  hourlyRate: number;
  overtimeRate: number;
  overtimeThresholdHours: number;
}

@Injectable({ providedIn: 'root' })
export class CompaniesService {
  constructor(private readonly api: ApiService) {}

  getCompanies() {
    return this.api.get<Company[]>('/companies');
  }

  createCompany(payload: CompanyPayload) {
    return this.api.post<Company>('/companies', payload);
  }

  updateCompany(id: string, payload: Partial<CompanyPayload>) {
    return this.api.patch<Company>(`/companies/${id}`, payload);
  }

  deleteCompany(id: string) {
    return this.api.delete<{ deleted: boolean }>(`/companies/${id}`);
  }
}

