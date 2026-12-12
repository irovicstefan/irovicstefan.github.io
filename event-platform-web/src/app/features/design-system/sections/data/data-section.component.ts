import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, of } from 'rxjs';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { StatusBadgeComponent, StatusBadgeTone } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import { matchesSearch } from '../../../../shared/text/search-text';
import { TeamInviteDialogComponent, TeamInviteDialogData } from '../../../../shared/ui/team-invite-dialog/team-invite-dialog.component';
import { TeamTableComponent } from '../../../../shared/ui/team-table/team-table.component';
import { HallEditorComponent, HallTableUse } from '../../../../core/venues/halls/hall-editor/hall-editor.component';
import { HallMapComponent } from '../../../../core/venues/halls/hall-map/hall-map.component';
import { isHallTable } from '../../../../core/venues/halls/hall-rules';
import { HallLayoutRequest, HallScheme, HallSchemeItem } from '../../../../core/venues/halls/hall.types';
import { Team, TeamInvitation, TeamInviteResult, TeamMember, TeamRoleChange } from '../../../../shared/ui/team-table/team.types';
import { DsExampleComponent } from '../../components/ds-example/ds-example.component';
import { DsSectionComponent } from '../../components/ds-section/ds-section.component';

type MealCode = 'standard' | 'vegetarian' | 'vegan' | 'child';
type GuestStatus = 'confirmed' | 'pending' | 'declined';
type GuestFilter = 'all' | GuestStatus;
type MealFilter = 'all' | MealCode;

interface SampleGuest {
  readonly id: number;
  readonly name: string;
  readonly group: string;
  readonly table: number | null;
  readonly meal: MealCode;
  readonly status: GuestStatus;
}

// Synthetic sample data; never use real guest data on this page.
const sampleGuests: readonly SampleGuest[] = [
  { id: 1, name: 'Jelena Marković', group: 'Porodica', table: 1, meal: 'standard', status: 'confirmed' },
  { id: 2, name: 'Nikola Đorđević', group: 'Porodica', table: 1, meal: 'vegetarian', status: 'confirmed' },
  { id: 3, name: 'Milica Stojanović', group: 'Prijatelji', table: 4, meal: 'vegan', status: 'pending' },
  { id: 4, name: 'Luka Stojanović', group: 'Prijatelji', table: 4, meal: 'child', status: 'pending' },
  { id: 5, name: 'Ivana Pavlović', group: 'Kolege', table: null, meal: 'standard', status: 'pending' },
  { id: 6, name: 'Dragan Ilić', group: 'Komšije', table: null, meal: 'standard', status: 'declined' },
  { id: 7, name: 'Ana Popović', group: 'Kumovi', table: 2, meal: 'standard', status: 'confirmed' },
  { id: 8, name: 'Marko Nikolić', group: 'Kumovi', table: 2, meal: 'vegetarian', status: 'confirmed' },
  { id: 9, name: 'Teodora Lazić', group: 'Prijatelji', table: 5, meal: 'standard', status: 'confirmed' },
  { id: 10, name: 'Vuk Petrović', group: 'Kolege', table: 6, meal: 'standard', status: 'pending' },
  { id: 11, name: 'Sara Kovačević', group: 'Kolege', table: 6, meal: 'vegan', status: 'confirmed' },
  { id: 12, name: 'Filip Tomić', group: 'Porodica', table: 3, meal: 'child', status: 'confirmed' },
  { id: 13, name: 'Mina Ristić', group: 'Komšije', table: null, meal: 'standard', status: 'pending' },
  { id: 14, name: 'Ognjen Savić', group: 'Prijatelji', table: 5, meal: 'standard', status: 'declined' },
];

const day = 24 * 60 * 60 * 1000;

// Synthetic team of an event: the signed-in owner, two collaborators and a pending invitation.
const sampleTeam: Team = {
  memberLimit: 10,
  members: [
    { userId: 'ds-you', displayName: 'Jovana Primer', email: 'jovana@example.test', role: 'owner', accountIsActive: true },
    { userId: 'ds-2', displayName: 'Petar Uzorak', email: 'petar@example.test', role: 'editor', accountIsActive: true },
    { userId: 'ds-3', displayName: 'Maja Test', email: 'maja@example.test', role: 'viewer', accountIsActive: false },
  ],
  invitations: [
    {
      id: 'ds-invitation',
      email: 'nikola@example.test',
      role: 'editor',
      createdAtUtc: new Date(Date.now() - 2 * day).toISOString(),
      expiresAtUtc: new Date(Date.now() + 12 * day).toISOString(),
      createdByName: 'Jovana Primer',
    },
  ],
};

// Seated guests and the seats they take, by table index.
const seatedSample: Record<number, { guests: number; seats: number }> = {
  0: { guests: 9, seats: 8 },
  1: { guests: 11, seats: 11 },
  3: { guests: 4, seats: 4 },
};

// Synthetic event copy of a hall scheme: six round tables, a long table for the couple and four
// landmarks, none overlapping. Table 4 has a name for the event, table 6 is not used; guests are seated
// at tables 1, 2 and 4, at table 2 more than it seats (a warning on the map, a lock in the editor).
const sampleHall: HallScheme = {
  id: 'ds-hall',
  columns: 16,
  rows: 12,
  version: 1,
  itemLimit: 150,
  items: [
    { id: 'ds-stage', type: 'stage', label: null, x: 5, y: 0, width: 6, height: 1, maxSeats: null, isSpecial: false },
    { id: 'ds-couple', type: 'longTable', label: 'Mladenci', x: 5, y: 1, width: 6, height: 1, maxSeats: 8, isSpecial: true },
    ...[0, 1, 2, 3, 4, 5].map((index) => ({
      id: `ds-table-${index + 1}`,
      type: 'roundTable' as const,
      label: String(index + 1),
      x: 1 + (index % 3) * 5,
      y: 3 + Math.floor(index / 3) * 3,
      width: 2,
      height: 2,
      maxSeats: 10,
      isSpecial: false,
      name: index === 3 ? 'Fotografi i muzika' : null,
      isUnused: index === 5,
      ...seatedSample[index],
    })),
    { id: 'ds-buffet', type: 'buffet', label: null, x: 14, y: 3, width: 1, height: 5, maxSeats: null, isSpecial: false },
    { id: 'ds-sweets', type: 'other', label: 'Slatki sto', x: 1, y: 9, width: 3, height: 1, maxSeats: null, isSpecial: false },
    { id: 'ds-floor', type: 'danceFloor', label: null, x: 5, y: 9, width: 6, height: 2, maxSeats: null, isSpecial: false },
    { id: 'ds-entrance', type: 'entrance', label: null, x: 7, y: 11, width: 2, height: 1, maxSeats: null, isSpecial: false },
  ],
};

@Component({
  selector: 'app-data-section',
  imports: [
    DsExampleComponent,
    DsSectionComponent,
    EmptyStateComponent,
    MatButtonModule,
    MatCheckboxModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatPaginatorModule,
    MatTableModule,
    ReactiveFormsModule,
    StatusBadgeComponent,
    TableFilterComponent,
    TeamTableComponent,
    HallEditorComponent,
    HallMapComponent,
    TranslocoDirective,
  ],
  templateUrl: './data-section.component.html',
})
export class DataSectionComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly dialog = inject(MatDialog);
  private readonly transloco = inject(TranslocoService);

  // Hall scheme editor: saving keeps the draft in the page only.
  protected readonly hall = signal<HallScheme>(sampleHall);
  // Read-only map with picking (the organizer's tables), and its tables behind a disclosure.
  protected readonly pickedHallItem = signal<HallSchemeItem | null>(null);
  protected readonly hallTables = computed(() => this.hall().items.filter(({ type }) => isHallTable(type)));
  protected readonly hallListOpen = signal(false);
  protected readonly hallListColumns = ['table', 'seats'];

  // A table picked in the list: the map scrolls to it and the selection bar shows it.
  protected showHallPick(map: HallMapComponent, item: HallSchemeItem): void {
    this.pickedHallItem.set(item);
    if (item.id) map.focusTable(item.id);
  }

  // As on the seating page: the bar disappears with the selection, so the focus goes back to the table.
  protected clearHallPick(map: HallMapComponent, item: HallSchemeItem): void {
    this.pickedHallItem.set(null);
    if (item.id) map.focusTable(item.id);
  }

  protected markHallTable({ id, isUnused }: HallTableUse): void {
    this.hall.update((hall) => ({ ...hall, items: hall.items.map((item) => (item.id === id ? { ...item, isUnused } : item)) }));
  }

  protected saveHall(request: HallLayoutRequest): void {
    this.hall.update((hall) => ({
      ...hall,
      ...request,
      version: hall.version + 1,
      items: request.items.map((item, index) => ({ ...item, id: item.id ?? `ds-new-${hall.version}-${index}` })),
    }));
  }

  // Team table: every action changes the local sample, so the confirmations can be tried.
  protected readonly team = signal<Team>(sampleTeam);
  protected readonly teamRoles = ['owner', 'editor', 'viewer'];

  // Addresses that start with "fail" show the dialog as when the email could not be sent.
  protected inviteToTeam(resend?: TeamInvitation): void {
    this.dialog.open<TeamInviteDialogComponent, TeamInviteDialogData>(TeamInviteDialogComponent, {
      data: {
        title: this.transloco.translate('designSystem.team.inviteTitle'),
        description: this.transloco.translate('designSystem.team.inviteText'),
        roles: this.teamRoles,
        defaultRole: 'editor',
        roleKeyPrefix: 'workspace.roles',
        resend,
        // "added…" shows the admin adding an existing account at once, "fail…" an email that was not sent.
        invite: (email, role) =>
          of<TeamInviteResult>(
            email.startsWith('added')
              ? { member: { userId: 'ds-added', displayName: 'Nikola Primer', email, role, accountIsActive: true }, emailSent: true }
              : {
                  id: 'ds-new',
                  email,
                  token: 'example-token',
                  role,
                  expiresAtUtc: new Date(Date.now() + 14 * day).toISOString(),
                  emailSent: !email.startsWith('fail'),
                },
          ),
        revoke: () => of(null),
      },
      width: '32rem',
      maxWidth: 'calc(100vw - 2rem)',
    });
  }

  protected changeTeamRole({ member, role }: TeamRoleChange): void {
    this.team.update((team) => ({ ...team, members: team.members.map((m) => (m.userId === member.userId ? { ...m, role } : m)) }));
  }

  protected removeTeamMember(member: TeamMember): void {
    this.team.update((team) => ({ ...team, members: team.members.filter(({ userId }) => userId !== member.userId) }));
  }

  protected revokeTeamInvitation(invitation: TeamInvitation): void {
    this.team.update((team) => ({ ...team, invitations: team.invitations.filter(({ id }) => id !== invitation.id) }));
  }

  // Guest table: the status actions and deleting change the local sample.
  private readonly guestData = signal(sampleGuests);
  protected readonly guestStatuses: readonly GuestStatus[] = ['confirmed', 'pending', 'declined'];
  protected readonly stats = computed(() => {
    const guests = this.guestData();
    return [
      { key: 'invited', value: guests.length },
      ...this.guestStatuses.map((status) => ({ key: status, value: guests.filter((guest) => guest.status === status).length })),
    ];
  });
  protected readonly columns = ['select', 'name', 'group', 'table', 'meal', 'status', 'actions'];
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly statusFilters: readonly GuestFilter[] = ['all', ...this.guestStatuses];
  protected readonly statusFilter = signal<GuestFilter>('all');
  protected readonly mealFilters: readonly MealFilter[] = ['all', 'standard', 'vegetarian', 'vegan', 'child'];
  protected readonly mealFilter = signal<MealFilter>('all');
  protected readonly guests = computed(() =>
    this.guestData().filter(
      (guest) =>
        (this.statusFilter() === 'all' || guest.status === this.statusFilter()) &&
        (this.mealFilter() === 'all' || guest.meal === this.mealFilter()) &&
        matchesSearch(this.query(), guest.name, guest.group),
    ),
  );

  protected readonly pageSizeOptions = [5, 10, 20];
  protected readonly pageSize = signal(5);
  // A new search always starts on the first page.
  protected readonly pageIndex = linkedSignal({
    source: () => [this.query(), this.statusFilter(), this.mealFilter()],
    computation: () => 0,
  });
  protected readonly pagedGuests = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.guests().slice(start, start + this.pageSize());
  });

  // Row selection keeps only the shown rows: a row hidden by a search, a filter or another page drops out.
  private readonly selection = linkedSignal<readonly SampleGuest[], ReadonlySet<number>>({
    source: this.pagedGuests,
    computation: (rows, previous) => {
      const shown = new Set(rows.map(({ id }) => id));
      return new Set([...(previous?.value ?? [])].filter((id) => shown.has(id)));
    },
  });
  protected readonly selectedGuests = computed(() => this.pagedGuests().filter(({ id }) => this.selection().has(id)));
  protected readonly allSelected = computed(
    () => this.pagedGuests().length > 0 && this.selectedGuests().length === this.pagedGuests().length,
  );

  protected isSelected(guest: SampleGuest): boolean {
    return this.selection().has(guest.id);
  }

  protected toggleGuest(guest: SampleGuest): void {
    this.selection.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(guest.id)) next.add(guest.id);
      return next;
    });
  }

  protected toggleAllGuests(): void {
    this.selection.set(this.allSelected() ? new Set() : new Set(this.pagedGuests().map(({ id }) => id)));
  }

  // The bar disappears with the selection, so the focus goes back to the table.
  protected clearGuestSelection(table: HTMLElement): void {
    this.selection.set(new Set());
    table.focus();
  }

  protected setGuestStatus(guests: readonly SampleGuest[], status: GuestStatus, table: HTMLElement): void {
    const ids = new Set(guests.map(({ id }) => id));
    this.guestData.update((all) => all.map((guest) => (ids.has(guest.id) ? { ...guest, status } : guest)));
    this.clearGuestSelection(table);
  }

  protected deleteGuests(guests: readonly SampleGuest[], table: HTMLElement): void {
    this.confirmation
      .confirm({
        title: this.transloco.translate('designSystem.data.deleteTitle', { count: guests.length }),
        message: this.transloco.translate('designSystem.data.deleteMessage'),
        confirmLabel: this.transloco.translate('designSystem.navigation.delete'),
        tone: 'danger',
      })
      .pipe(filter(Boolean))
      .subscribe(() => {
        const ids = new Set(guests.map(({ id }) => id));
        this.guestData.update((all) => all.filter((guest) => !ids.has(guest.id)));
        this.clearGuestSelection(table);
      });
  }

  protected changePage({ pageIndex, pageSize }: PageEvent): void {
    this.pageSize.set(pageSize);
    this.pageIndex.set(pageIndex);
  }

  protected statusTone(status: GuestStatus): StatusBadgeTone {
    return statusTones[status];
  }
}

const statusTones: Record<GuestStatus, StatusBadgeTone> = {
  confirmed: 'success',
  pending: 'warning',
  declined: 'neutral',
};
