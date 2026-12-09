import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { matchesSearch } from '../../../../shared/text/search-text';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import { CreateVenueDialogComponent } from '../../components/create-venue-dialog/create-venue-dialog.component';
import { AdminApi } from '../../data-access/admin.api';
import { AdminVenue, CreatedVenue } from '../../data-access/admin.types';

// Search and filters apply to the loaded list in the browser.
const venueFilters = {
  all: () => true,
  active: (venue: AdminVenue) => venue.isActive,
  inactive: (venue: AdminVenue) => !venue.isActive,
  noOwner: (venue: AdminVenue) => venue.owners.length === 0,
} satisfies Record<string, (venue: AdminVenue) => boolean>;

type VenueFilter = keyof typeof venueFilters;

// Partner venues (plan 8.1 ADM-01). A new venue opens right away, so its members can be completed. A venue
// whose owner has not accepted the invitation yet has no owner (plan 16.9); the list shows the invitation.
@Component({
  selector: 'app-admin-venues-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TableFilterComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-venues.page.html',
})
export class AdminVenuesPage {
  private readonly api = inject(AdminApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly venues = rxResource({ stream: () => this.api.listVenues(), defaultValue: [] });
  protected readonly problem = computed(() => getApiProblemDetails(this.venues.error()));
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly filters = Object.keys(venueFilters) as VenueFilter[];
  protected readonly filter = signal<VenueFilter>('all');
  protected readonly rows = computed(() => {
    const format = new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'medium' });
    const query = this.query();
    const matchesFilter = venueFilters[this.filter()];
    return this.venues
      .value()
      .filter(
        (venue) =>
          matchesFilter(venue) &&
          matchesSearch(
            query,
            venue.name,
            venue.city,
            ...venue.owners.flatMap(({ displayName, email }) => [displayName, email]),
            ...venue.pendingOwnerEmails,
          ),
      )
      .map((venue) => ({ ...venue, createdLabel: format.format(new Date(venue.createdAtUtc)) }));
  });
  protected readonly columns = ['venue', 'owners', 'status', 'createdAt'];

  protected showAll(): void {
    this.search.setValue('');
    this.filter.set('all');
  }

  protected createVenue(): void {
    this.dialog
      .open<CreateVenueDialogComponent, void, CreatedVenue>(CreateVenueDialogComponent, {
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((venue) => {
        this.announceCreated(venue);
        void this.router.navigate([venue.id], { relativeTo: this.route });
      });
  }

  // Says what happened to the owner; a missing email is a warning, because the owner does not know yet.
  private announceCreated({ name, ownerEmail: email, ownerAdded, emailSent }: CreatedVenue): void {
    const key = ownerAdded
      ? emailSent
        ? 'createdOwnerAdded'
        : 'createdOwnerNotNotified'
      : emailSent
        ? 'createdInvited'
        : 'createdNotSent';
    const message = this.transloco.translate(`admin.venues.${key}`, { name, email });
    if (emailSent) this.notification.success(message);
    else this.notification.warning(message);
  }
}
