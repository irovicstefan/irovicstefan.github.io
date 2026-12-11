import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { UnsavedChanges } from '../../../../core/routing/unsaved-changes.guard';
import { isPrototypeVenue } from '../../../../core/prototype/prototype-data';
import { venueProfileFormGroup, venueProfileRequest, venueProfileValue } from '../../../../core/venues/venue-profile';
import { VenueProfileFieldsComponent } from '../../../../core/venues/venue-profile-fields/venue-profile-fields.component';
import { VenueProfileViewComponent } from '../../../../core/venues/venue-profile-view/venue-profile-view.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// The venue profile (plan 8.2 VEN-01): address, contact, description, arrival and parking, which the
// organizers of the venue's events see. Owners change it, coordinators read it; name and city are
// kept by the platform admin. Unsaved edits are confirmed before leaving the page.
@Component({
  selector: 'app-venue-profile-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    TranslocoDirective,
    VenueProfileFieldsComponent,
    VenueProfileViewComponent,
  ],
  templateUrl: './venue-profile.page.html',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class VenueProfilePage implements UnsavedChanges {
  private readonly api = inject(VenuesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeVenue(this.venueId()));
  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly isOwner = computed(() => this.venue().role === 'owner');
  protected readonly profile = rxResource({
    params: () => (this.isDemo() ? undefined : this.venueId()),
    stream: ({ params }) => this.api.getProfile(params),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.profile.error()));
  protected readonly saving = signal(false);
  protected readonly form = venueProfileFormGroup();

  constructor() {
    // The form follows the saved profile; a failed save keeps what was typed.
    effect(() => {
      const profile = this.profile.value();
      if (profile) untracked(() => this.form.reset(venueProfileValue(profile)));
    });
  }

  hasUnsavedChanges(): boolean {
    return this.form.dirty;
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) event.preventDefault();
  }

  protected save(): void {
    if (this.saving()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid || this.form.pristine) return;

    this.saving.set(true);
    this.api
      .updateProfile(this.venueId(), venueProfileRequest(this.form.getRawValue()))
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          this.profile.set(saved);
          this.notification.success(this.transloco.translate('venuePortal.profile.saved'));
        },
        error: (error: unknown) => this.notification.error(problemMessage(error, this.transloco)),
      });
  }
}
