import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CompaniesService, Company } from '../../core/companies.service';

@Component({
  selector: 'app-companies-page',
  imports: [ReactiveFormsModule],
  templateUrl: './companies.page.html',
  styleUrl: './companies.page.scss',
})
export class CompaniesPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  companies: Company[] = [];
  editingCompanyId: string | null = null;
  selectedCompany: Company | null = null;
  isFormModalOpen = false;
  isDetailsModalOpen = false;
  isLoading = true;
  isSaving = false;
  deletingCompanyId: string | null = null;
  successMessage = '';
  errorMessage = '';

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    hourlyRate: [0, [Validators.required, Validators.min(0.01)]],
    overtimeRate: [0, [Validators.required, Validators.min(0.01)]],
    overtimeThresholdHours: [0, [Validators.required, Validators.min(0.01)]],
  });

  constructor(private readonly companiesService: CompaniesService) {}

  ngOnInit() {
    this.loadCompanies();
  }

  loadCompanies() {
    this.isLoading = true;
    this.errorMessage = '';

    this.companiesService
      .getCompanies()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (companies) => {
          this.companies = [...companies];
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not load companies. Please try again.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  submit() {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Enter a company name and positive pay rates.';
      return;
    }

    this.isSaving = true;
    const payload = this.form.getRawValue();
    const request = this.editingCompanyId
      ? this.companiesService.updateCompany(this.editingCompanyId, payload)
      : this.companiesService.createCompany(payload);

    request
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (company) => {
          if (this.editingCompanyId) {
            this.companies = this.companies.map((item) =>
              item.id === company.id ? company : item,
            );
            this.successMessage = 'Company updated.';
          } else {
            this.companies = [company, ...this.companies];
            this.successMessage = 'Company created.';
          }

          this.closeFormModal();
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not save company. Please check the details.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  editCompany(company: Company) {
    this.openFormModal(company);
  }

  openFormModal(company?: Company) {
    this.selectedCompany = null;
    this.isDetailsModalOpen = false;
    this.editingCompanyId = company?.id ?? null;
    this.successMessage = '';
    this.errorMessage = '';

    if (company) {
      this.form.setValue({
        name: company.name,
        hourlyRate: this.toNumber(company.hourlyRate),
        overtimeRate: this.toNumber(company.overtimeRate),
        overtimeThresholdHours: company.overtimeThresholdHours,
      });
    } else {
      this.resetForm();
    }

    this.isFormModalOpen = true;
  }

  closeFormModal() {
    this.isFormModalOpen = false;
    this.resetForm();
  }

  openDetailsModal(company: Company) {
    this.selectedCompany = company;
    this.isFormModalOpen = false;
    this.isDetailsModalOpen = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  closeDetailsModal() {
    this.isDetailsModalOpen = false;
    this.selectedCompany = null;
  }

  deleteCompany(company: Company) {
    this.successMessage = '';
    this.errorMessage = '';
    this.deletingCompanyId = company.id;

    this.companiesService.deleteCompany(company.id).subscribe({
      next: () => {
        this.companies = this.companies.filter((item) => item.id !== company.id);
        this.successMessage = 'Company deleted.';

        if (this.editingCompanyId === company.id) {
          this.closeFormModal();
        }

        if (this.selectedCompany?.id === company.id) {
          this.closeDetailsModal();
        }

        this.deletingCompanyId = null;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Could not delete company. Remove related shifts first.';
        this.deletingCompanyId = null;
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  cancelEdit() {
    this.closeFormModal();
  }

  formatMoney(value: number | string) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(this.toNumber(value));
  }

  formatHours(value: number) {
    return new Intl.NumberFormat('en-GB', {
      maximumFractionDigits: 2,
      minimumFractionDigits: value % 1 === 0 ? 0 : 1,
    }).format(value);
  }

  formatDate(value: string) {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  }

  private resetForm() {
    this.editingCompanyId = null;
    this.form.reset({
      name: '',
      hourlyRate: 0,
      overtimeRate: 0,
      overtimeThresholdHours: 0,
    });
  }

  private toNumber(value: number | string) {
    return typeof value === 'number' ? value : Number(value);
  }
}
