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
import { emailAddress, emailAddressMaxLength } from '../../../../shared/forms/email-address';
import { requiredText } from '../../../../shared/forms/required-text';

// Creates a partner venue with the address of its owner (plan 16.9): an existing account becomes the
// owner at once, any other address gets an owner invitation. Closes with the created venue, which says
// what happened.
@Component({
  selector: 'app-create-venue-dialog',
  imports: [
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
  protected readonly emailMaxLength = emailAddressMaxLength;
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueNameMaxLength)] }),
    city: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueCityMaxLength)] }),
    ownerEmail: new FormControl('', { nonNullable: true, validators: [requiredText, emailAddress] }),
  });
  protected readonly saving = signal(false);
  protected readonly submitError = signal<unknown>(null);
  protected readonly problem = computed(() => getApiProblemDetails(this.submitError()));

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { name, city, ownerEmail } = this.form.getRawValue();
    if (this.form.invalid) return;

    this.submitError.set(null);
    this.setSaving(true);
    this.api
      .createVenue({ name: name.trim(), city: city.trim(), ownerEmail: ownerEmail.trim() })
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (venue) => this.dialogRef.close(venue),
        error: (error: unknown) => this.submitError.set(error),
      });
  }

  // The dialog stays open while the request runs, so its result is never lost.
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
