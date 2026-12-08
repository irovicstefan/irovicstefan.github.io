import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { finalize } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { venueProfileFormGroup, venueProfileRequest, venueProfileValue } from '../../../../core/venues/venue-profile';
import { VenueProfileFieldsComponent } from '../../../../core/venues/venue-profile-fields/venue-profile-fields.component';
import { VenueProfileViewComponent } from '../../../../core/venues/venue-profile-view/venue-profile-view.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { VenuesApi } from '../../data-access/venues.api';

// The venue profile (plan 8.2 VEN-01): address, contact, description, arrival and parking, which the
// organizers of the venue's events see. Owners change it, coordinators read it; name and city are
// kept by the platform admin.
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
})
export class VenueProfilePage {
  private readonly api = inject(VenuesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => this.venueId() === 'demo');
  private readonly venue = rxResource({
    params: () => (this.isDemo() ? undefined : this.venueId()),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly isOwner = computed(() => this.venue.value()?.role === 'owner');
  protected readonly profile = rxResource({
    params: () => (this.isDemo() ? undefined : this.venueId()),
    stream: ({ params }) => this.api.getProfile(params),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.profile.error() ?? this.venue.error()));
  protected readonly saving = signal(false);
  protected readonly form = venueProfileFormGroup();

  constructor() {
    // The form follows the saved profile; a failed save keeps what was typed.
    effect(() => {
      const profile = this.profile.value();
      if (profile) untracked(() => this.form.reset(venueProfileValue(profile)));
    });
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
        error: (error: unknown) =>
          this.notification.error(getApiProblemDetails(error)?.detail || this.transloco.translate('navigationError.genericDescription')),
      });
  }
}
