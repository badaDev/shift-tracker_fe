import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CompaniesService, Company } from '../../core/companies.service';
import {
  BreakType,
  PaymentStatus,
  Shift,
  ShiftFilters,
  ShiftPayload,
  ShiftsService,
} from '../../core/shifts.service';

@Component({
  selector: 'app-shifts-page',
  imports: [ReactiveFormsModule],
  templateUrl: './shifts.page.html',
  styleUrl: './shifts.page.scss',
})
export class ShiftsPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  companies: Company[] = [];
  shifts: Shift[] = [];
  editingShiftId: string | null = null;
  selectedShift: Shift | null = null;
  isFormModalOpen = false;
  isDetailsModalOpen = false;
  deletingShiftId: string | null = null;
  updatingPaymentShiftId: string | null = null;
  loadingShifts = true;
  loadingCompanies = true;
  savingShift = false;
  successMessage = '';
  errorMessage = '';

  readonly form = this.formBuilder.nonNullable.group({
    companyId: ['', Validators.required],
    startDate: ['', Validators.required],
    startTime: ['', Validators.required],
    endDate: ['', Validators.required],
    endTime: ['', Validators.required],
    breakMinutes: [0, [Validators.required, Validators.min(0)]],
    breakType: ['UNPAID' as BreakType, Validators.required],
  });

  readonly filtersForm = this.formBuilder.nonNullable.group({
    companyId: [''],
    paymentStatus: ['' as PaymentStatus | ''],
  });

  constructor(
    private readonly companiesService: CompaniesService,
    private readonly shiftsService: ShiftsService,
  ) {}

  ngOnInit() {
    this.loadInitialData();
  }

  loadInitialData() {
    this.loadCompanies();
    this.loadShifts();
  }

  loadCompanies() {
    this.loadingCompanies = true;
    this.errorMessage = '';

    this.companiesService
      .getCompanies()
      .pipe(
        finalize(() => {
          this.loadingCompanies = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (companies) => {
          this.companies = [...companies];

          if (!this.form.controls.companyId.value && companies[0]) {
            this.form.patchValue({ companyId: companies[0].id });
          }

          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not load companies. Please try again.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  loadShifts() {
    this.loadingShifts = true;
    this.errorMessage = '';

    this.shiftsService
      .getShifts(this.getFilters())
      .pipe(
        finalize(() => {
          this.loadingShifts = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (shifts) => {
          this.shifts = [...shifts];
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not load shifts. Please try again.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  applyFilters() {
    this.loadShifts();
  }

  clearFilters() {
    this.filtersForm.reset({ companyId: '', paymentStatus: '' });
    this.applyFilters();
  }

  submit() {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Fill in the shift details before saving.';
      return;
    }

    const payload = this.buildPayload();

    if (!payload) {
      return;
    }

    this.savingShift = true;
    const request = this.editingShiftId
      ? this.shiftsService.updateShift(this.editingShiftId, payload)
      : this.shiftsService.createShift(payload);

    request
      .pipe(
        finalize(() => {
          this.savingShift = false;
          this.changeDetectorRef.detectChanges();
        }),
      )
      .subscribe({
        next: (shift) => {
          if (this.editingShiftId) {
            this.shifts = this.shifts.map((item) => (item.id === shift.id ? shift : item));
            this.successMessage = 'Shift updated.';
          } else {
            this.shifts = [shift, ...this.shifts];
            this.successMessage = 'Shift created.';
          }

          this.closeFormModal();
          this.changeDetectorRef.detectChanges();
        },
        error: () => {
          this.errorMessage = 'Could not save shift. Please check the details.';
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  editShift(shift: Shift) {
    this.openFormModal(shift);
  }

  openFormModal(shift?: Shift) {
    this.selectedShift = null;
    this.isDetailsModalOpen = false;
    this.successMessage = '';
    this.errorMessage = '';

    if (!this.companies.length) {
      this.errorMessage = 'Create a company before adding shifts.';
      return;
    }

    this.editingShiftId = shift?.id ?? null;
    this.isFormModalOpen = true;

    if (!shift) {
      this.resetForm();
      return;
    }

    this.editingShiftId = shift.id;
    this.form.setValue({
      companyId: shift.companyId,
      startDate: this.toDateInput(shift.startTime),
      startTime: this.toTimeInput(shift.startTime),
      endDate: this.toDateInput(shift.endTime),
      endTime: this.toTimeInput(shift.endTime),
      breakMinutes: shift.breakMinutes,
      breakType: shift.breakType,
    });
  }

  closeFormModal() {
    this.isFormModalOpen = false;
    this.resetForm();
  }

  openDetailsModal(shift: Shift) {
    this.selectedShift = shift;
    this.isFormModalOpen = false;
    this.isDetailsModalOpen = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  closeDetailsModal() {
    this.isDetailsModalOpen = false;
    this.selectedShift = null;
  }

  deleteShift(shift: Shift) {
    this.successMessage = '';
    this.errorMessage = '';
    this.deletingShiftId = shift.id;

    this.shiftsService.deleteShift(shift.id).subscribe({
      next: () => {
        this.shifts = this.shifts.filter((item) => item.id !== shift.id);
        this.successMessage = 'Shift deleted.';

        if (this.editingShiftId === shift.id) {
          this.closeFormModal();
        }

        if (this.selectedShift?.id === shift.id) {
          this.closeDetailsModal();
        }

        this.deletingShiftId = null;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Could not delete shift. Please try again.';
        this.deletingShiftId = null;
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  updatePaymentStatus(shift: Shift, paymentStatus: PaymentStatus) {
    this.successMessage = '';
    this.errorMessage = '';
    this.updatingPaymentShiftId = shift.id;

    this.shiftsService.updatePaymentStatus(shift.id, paymentStatus).subscribe({
      next: (updatedShift) => {
        this.shifts = this.shifts.map((item) =>
          item.id === updatedShift.id ? updatedShift : item,
        );
        if (this.selectedShift?.id === updatedShift.id) {
          this.selectedShift = updatedShift;
        }
        this.successMessage = `Shift marked ${paymentStatus.toLowerCase()}.`;
        this.updatingPaymentShiftId = null;
        this.changeDetectorRef.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Could not update payment status.';
        this.updatingPaymentShiftId = null;
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  cancelEdit() {
    this.closeFormModal();
  }

  getCompanyName(shift: Shift) {
    return (
      shift.company?.name ??
      this.companies.find((company) => company.id === shift.companyId)?.name ??
      'Company'
    );
  }

  formatMoney(value: number | string) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(typeof value === 'number' ? value : Number(value));
  }

  formatHours(value: number) {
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

  formatTime(value: string) {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(value));
  }

  formatDateTime(value: string) {
    return `${this.formatDate(value)}, ${this.formatTime(value)}`;
  }

  private buildPayload(): ShiftPayload | null {
    const value = this.form.getRawValue();
    const startTime = this.combineDateAndTime(value.startDate, value.startTime);
    const endTime = this.combineDateAndTime(value.endDate, value.endTime);

    if (endTime <= startTime) {
      this.errorMessage = 'End time must be after start time.';
      return null;
    }

    return {
      companyId: value.companyId,
      date: value.startDate,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      breakMinutes: value.breakMinutes,
      breakType: value.breakType,
    };
  }

  private getFilters(): ShiftFilters {
    const filters = this.filtersForm.getRawValue();

    return {
      companyId: filters.companyId || undefined,
      paymentStatus: filters.paymentStatus || undefined,
    };
  }

  private resetForm() {
    this.editingShiftId = null;
    this.form.reset({
      companyId: this.companies[0]?.id ?? '',
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
      breakMinutes: 0,
      breakType: 'UNPAID',
    });
  }

  private combineDateAndTime(date: string, time: string) {
    return new Date(`${date}T${time}:00`);
  }

  private toDateInput(value: string) {
    const date = new Date(value);
    return [
      date.getFullYear(),
      this.padDatePart(date.getMonth() + 1),
      this.padDatePart(date.getDate()),
    ].join('-');
  }

  private toTimeInput(value: string) {
    const date = new Date(value);
    return `${this.padDatePart(date.getHours())}:${this.padDatePart(date.getMinutes())}`;
  }

  private padDatePart(value: number) {
    return value.toString().padStart(2, '0');
  }
}
