import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { AdminApi } from '../../data-access/admin.api';
import { CreatedVenue } from '../../data-access/admin.types';
import { venueCityMaxLength, venueNameMaxLength } from '../../venue-form';
import { AccountPickerComponent, accountPickerControl } from '../account-picker/account-picker.component';
import { requiredText } from '../../../../shared/forms/required-text';

// Creates a partner venue with its first owner; closes with the created venue.
@Component({
  selector: 'app-create-venue-dialog',
  imports: [
    AccountPickerComponent,
    ErrorStateComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './create-venue-dialog.component.html',
})
export class CreateVenueDialogComponent {
  private readonly api = inject(AdminApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<CreateVenueDialogComponent, CreatedVenue>>(MatDialogRef);

  protected readonly nameMaxLength = venueNameMaxLength;
  protected readonly cityMaxLength = venueCityMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueNameMaxLength)] }),
    city: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueCityMaxLength)] }),
    owner: accountPickerControl(),
  });
  protected readonly saving = signal(false);
  protected readonly submitError = signal<unknown>(null);
  protected readonly problem = computed(() => getApiProblemDetails(this.submitError()));

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { name, city, owner } = this.form.getRawValue();
    if (this.form.invalid || !owner || typeof owner === 'string') return;

    this.submitError.set(null);
    this.setSaving(true);
    this.api
      .createVenue({ name: name.trim(), city: city.trim(), ownerUserId: owner.id })
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (venue) => this.dialogRef.close(venue),
        error: (error: unknown) => {
          this.submitError.set(error);
          if (this.problem()?.code === 'VENUE_MEMBER_UNAVAILABLE') this.form.controls.owner.reset();
        },
      });
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
