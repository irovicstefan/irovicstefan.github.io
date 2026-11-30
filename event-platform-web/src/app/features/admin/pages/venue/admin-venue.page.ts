import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { VenueRole } from '../../../../core/workspaces/workspace.types';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { adminProblemMessage } from '../../admin-problem';
import {
  AddMemberDialogComponent,
  AddMemberDialogData,
  AddMemberDialogResult,
} from '../../components/add-member-dialog/add-member-dialog.component';
import { AdminApi } from '../../data-access/admin.api';
import { AdminVenueDetail, AdminVenueMember } from '../../data-access/admin.types';
import { requiredText, venueCityMaxLength, venueNameMaxLength } from '../../venue-form';

// One action at a time; a member action is keyed by the member's account.
type VenueAction = 'details' | 'active' | `member:${string}`;

const venueRoles: readonly VenueRole[] = ['owner', 'coordinator'];

// Partner venue detail for the platform admin (plan 19.1): details, status and members.
// The API keeps at least one active owner and serializes membership changes.
@Component({
  selector: 'app-admin-venue-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressSpinnerModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-venue.page.html',
})
export class AdminVenuePage {
  private readonly api = inject(AdminApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly venueId = input.required<string>();

  protected readonly venue = rxResource({ params: () => this.venueId(), stream: ({ params }) => this.api.getVenue(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.venue.error()));
  protected readonly createdLabel = computed(() => {
    const venue = this.venue.value();
    return venue ? new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'medium' }).format(new Date(venue.createdAtUtc)) : '';
  });
  protected readonly running = signal<VenueAction | null>(null);
  protected readonly roles = venueRoles;
  protected readonly memberColumns = ['account', 'role', 'actions'];
  protected readonly nameMaxLength = venueNameMaxLength;
  protected readonly cityMaxLength = venueCityMaxLength;

  protected readonly detailsForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueNameMaxLength)] }),
    city: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueCityMaxLength)] }),
  });

  // Saved name and city; the form follows them, but not other changes such as members.
  private readonly savedDetails = computed(
    () => {
      const venue = this.venue.value();
      return venue ? { name: venue.name, city: venue.city } : null;
    },
    { equal: (a, b) => a?.name === b?.name && a?.city === b?.city },
  );

  constructor() {
    effect(() => {
      const details = this.savedDetails();
      if (details) untracked(() => this.detailsForm.reset(details));
    });
  }

  protected saveDetails(): void {
    if (this.running()) return;

    this.detailsForm.markAllAsTouched();
    if (this.detailsForm.invalid) return;
    if (this.detailsForm.pristine) return;

    const { name, city } = this.detailsForm.getRawValue();
    this.apply('details', this.api.updateVenue(this.venueId(), { name: name.trim(), city: city.trim() }), 'admin.venue.saved');
  }

  protected addMember(venue: AdminVenueDetail): void {
    if (this.running()) return;

    this.dialog
      .open<AddMemberDialogComponent, AddMemberDialogData, AddMemberDialogResult>(AddMemberDialogComponent, {
        data: { venue },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(({ venue: updated, memberName }) => {
        this.venue.set(updated);
        this.notification.success(this.transloco.translate('admin.venue.memberAdded', { name: memberName }));
      });
  }

  protected changeRole(member: AdminVenueMember, role: VenueRole): void {
    if (this.running() || member.role === role) return;

    this.apply(`member:${member.userId}`, this.api.setVenueMember(this.venueId(), member.userId, role), 'admin.venue.roleChanged', {
      name: member.displayName,
    });
  }

  protected removeMember(member: AdminVenueMember): void {
    if (this.running()) return;

    const params = { name: member.displayName };
    this.confirm('admin.venue.removeMember', params, 'danger', () =>
      this.apply(
        `member:${member.userId}`,
        this.api.removeVenueMember(this.venueId(), member.userId),
        'admin.venue.removeMember.done',
        params,
      ),
    );
  }

  protected toggleActive(venue: AdminVenueDetail): void {
    if (this.running()) return;

    const activate = !venue.isActive;
    const prefix = activate ? 'admin.venue.activate' : 'admin.venue.deactivate';
    const params = { name: venue.name };
    this.confirm(prefix, params, activate ? 'default' : 'danger', () =>
      this.apply('active', this.api.setVenueActive(venue.id, activate), `${prefix}.done`, params),
    );
  }

  // Asks with the texts under `<prefix>.title|message|confirm`.
  private confirm(prefix: string, params: Record<string, string>, tone: 'default' | 'danger', proceed: () => void): void {
    this.confirmation
      .confirm({
        title: this.transloco.translate(`${prefix}.title`, params),
        message: this.transloco.translate(`${prefix}.message`, params),
        confirmLabel: this.transloco.translate(`${prefix}.confirm`),
        tone,
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(proceed);
  }

  // Runs one change; the API answers with the updated venue, which replaces the shown one.
  private apply(action: VenueAction, change: Observable<AdminVenueDetail>, doneKey: string, options: { name?: string } = {}): void {
    this.running.set(action);
    change
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.venue.set(updated);
          this.notification.success(this.transloco.translate(doneKey, { name: options.name ?? updated.name }));
        },
        error: (error: unknown) => this.notification.error(adminProblemMessage(error, this.transloco)),
      });
  }
}
