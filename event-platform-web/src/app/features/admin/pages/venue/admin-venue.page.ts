import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { LanguageService } from '../../../../core/i18n/language.service';
import { TeamManagerComponent } from '../../../../core/teams/team-manager/team-manager.component';
import { HallListComponent } from '../../../../core/venues/halls/hall-list/hall-list.component';
import { venueProfileFormGroup, venueProfileRequest, venueProfileValue } from '../../../../core/venues/venue-profile';
import { VenueProfileFieldsComponent } from '../../../../core/venues/venue-profile-fields/venue-profile-fields.component';
import { venueRoles } from '../../../../core/workspaces/workspace.types';
import { requiredText } from '../../../../shared/forms/required-text';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { AdminApi } from '../../data-access/admin.api';
import { AdminVenueDetail } from '../../data-access/admin.types';
import { venueCityMaxLength, venueNameMaxLength } from '../../venue-form';

// One venue action at a time; team changes run in the team manager.
type VenueAction = 'details' | 'active' | 'delete';

// Partner venue detail for the platform admin (plan 19.1), in the detail order of plan 16.7.2:
// details, the team (shared team table; an existing account joins at once, any other address is
// invited, plan 16.9), then status and deletion. The API serializes team changes and keeps an active
// owner once the venue has one.
@Component({
  selector: 'app-admin-venue-page',
  imports: [
    ErrorStateComponent,
    HallListComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TeamManagerComponent,
    TranslocoDirective,
    VenueProfileFieldsComponent,
  ],
  templateUrl: './admin-venue.page.html',
})
export class AdminVenuePage {
  private readonly api = inject(AdminApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly venueId = input.required<string>();

  protected readonly venue = rxResource({ params: () => this.venueId(), stream: ({ params }) => this.api.getVenue(params) });
  protected readonly problem = computed(() => getApiProblemDetails(this.venue.error()));
  protected readonly createdLabel = computed(() => {
    const venue = this.venue.value();
    return venue ? new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'medium' }).format(new Date(venue.createdAtUtc)) : '';
  });
  protected readonly running = signal<VenueAction | null>(null);
  protected readonly team = computed(() => this.api.venueTeam(this.venueId()));
  protected readonly halls = computed(() => this.api.venueHalls(this.venueId()));
  protected readonly hallLink = (hallId: string) => ['/admin/venues', this.venueId(), 'halls', hallId];
  protected readonly roles = venueRoles;
  protected readonly nameMaxLength = venueNameMaxLength;
  protected readonly cityMaxLength = venueCityMaxLength;

  protected readonly detailsForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueNameMaxLength)] }),
    city: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(venueCityMaxLength)] }),
    profile: venueProfileFormGroup(),
  });

  // Saved details and profile; the form follows them, but not other changes such as the status.
  private readonly savedDetails = computed(
    () => {
      const venue = this.venue.value();
      return venue ? { name: venue.name, city: venue.city, profile: venueProfileValue(venue) } : null;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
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

    const { name, city, profile } = this.detailsForm.getRawValue();
    this.apply(
      'details',
      this.api.updateVenue(this.venueId(), { name: name.trim(), city: city.trim(), ...venueProfileRequest(profile) }),
      'admin.venue.saved',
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

  // Only a venue without events; the API checks it again (VENUE_HAS_EVENTS).
  protected deleteVenue(venue: AdminVenueDetail): void {
    if (this.running() || venue.eventCount > 0) return;

    const params = { name: venue.name };
    this.confirm('admin.venue.delete', params, 'danger', () => {
      this.running.set('delete');
      this.api
        .deleteVenue(venue.id)
        .pipe(
          finalize(() => this.running.set(null)),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe({
          next: () => {
            this.notification.success(this.transloco.translate('admin.venue.delete.done', params));
            void this.router.navigate(['..'], { relativeTo: this.route });
          },
          error: (error: unknown) => {
            this.notification.error(problemMessage(error, this.transloco));
            this.venue.reload();
          },
        });
    });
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
        error: (error: unknown) => this.notification.error(problemMessage(error, this.transloco)),
      });
  }
}
