import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { VenueRole } from '../../../../core/workspaces/workspace.types';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { adminProblemMessage } from '../../admin-problem';
import { AdminApi } from '../../data-access/admin.api';
import { Team } from '../../../../shared/ui/team-table/team.types';
import { AccountPickerComponent, accountPickerControl } from '../account-picker/account-picker.component';

export interface AddMemberDialogData {
  readonly venueId: string;
  readonly venueName: string;
  // Accounts already in the team, left out of the picker.
  readonly memberIds: readonly string[];
}

export interface AddMemberDialogResult {
  readonly team: Team<VenueRole>;
  readonly memberName: string;
}

const venueRoles: readonly VenueRole[] = ['owner', 'coordinator'];

// Adds an existing active account to a venue team (platform admin only; it takes a seat like an
// invitation, without creating a new account); closes with the updated team.
@Component({
  selector: 'app-add-member-dialog',
  imports: [
    AccountPickerComponent,
    ErrorStateComponent,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    ReactiveFormsModule,
    TranslocoDirective,
  ],
  templateUrl: './add-member-dialog.component.html',
})
export class AddMemberDialogComponent {
  private readonly api = inject(AdminApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject<MatDialogRef<AddMemberDialogComponent, AddMemberDialogResult>>(MatDialogRef);
  private readonly transloco = inject(TranslocoService);
  protected readonly data = inject<AddMemberDialogData>(MAT_DIALOG_DATA);

  protected readonly roles = venueRoles;
  protected readonly form = new FormGroup({
    account: accountPickerControl(),
    role: new FormControl<VenueRole>('coordinator', { nonNullable: true }),
  });
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly traceId = signal<string | undefined>(undefined);

  protected submit(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    const { account, role } = this.form.getRawValue();
    if (this.form.invalid || !account || typeof account === 'string') return;

    this.errorMessage.set(null);
    this.setSaving(true);
    this.api
      .setVenueMember(this.data.venueId, account.id, role)
      .pipe(
        finalize(() => this.setSaving(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (team) => this.dialogRef.close({ team, memberName: account.displayName }),
        error: (error: unknown) => {
          const problem = getApiProblemDetails(error);
          this.errorMessage.set(adminProblemMessage(error, this.transloco));
          this.traceId.set(problem?.traceId);
          if (problem?.code === 'VENUE_MEMBER_UNAVAILABLE') this.form.controls.account.reset();
        },
      });
  }

  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving;
  }
}
