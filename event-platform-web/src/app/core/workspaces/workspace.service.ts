import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject, signal, untracked } from '@angular/core';
import { Observable, forkJoin, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { REQUIRES_SESSION } from '../auth/session-expired.interceptor';
import { APP_CONFIG } from '../config/app-config';
import { readPreference, writePreference } from '../storage/preference-storage';
import { EventMembership, LastUsed, Memberships, VenueMembership, Workspace, WorkspacePlace } from './workspace.types';

const accountUrl = '/account';
const lastWorkspaceKey = 'event-platform-last-workspace';
const noMemberships: Memberships = { admin: false, events: [], venues: [] };

interface StoredWorkspace extends LastUsed {
  readonly userId: string;
  // The last workspace's root, the start page.
  readonly url?: string;
}

// Where a signed-in account can work (plan 5.1, 16.7.2): the platform admin portal and the venue
// and event portals it is a member of. Decides where "/" and sign-in land and feeds the shell's
// navigation and header switcher. The API stays the authority: a portal still checks access on open.
@Service()
export class WorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;
  private cached?: Observable<Memberships>;
  private readonly latest = signal<Memberships | undefined>(undefined);
  // The memberships last loaded, so the navigation follows every reload (a rename, an accepted
  // invitation, the switcher opening). A failed reload keeps the previous value.
  readonly loaded = this.latest.asReadonly();

  // Cached; pass `refresh` where current memberships matter (start page, lists, after a change).
  memberships(refresh = false): Observable<Memberships> {
    if (refresh || !this.cached) {
      this.cached = this.auth.loadSession().pipe(
        switchMap((user) =>
          user
            ? forkJoin({ events: this.list<EventMembership>('events'), venues: this.list<VenueMembership>('venues') }).pipe(
                map(({ events, venues }) => ({ admin: user.canAccessAdmin, events, venues })),
              )
            : of(noMemberships),
        ),
        tap({
          next: (memberships) => this.latest.set(memberships),
          // A failed load is not cached, so the next caller tries again.
          error: () => (this.cached = undefined),
        }),
        shareReplay(1),
      );
    }
    return this.cached;
  }

  workspaces(refresh = false): Observable<readonly Workspace[]> {
    return this.memberships(refresh).pipe(map(toWorkspaces));
  }

  // The last workspace used, if still available; otherwise the first one (admin, venues, then events
  // by date). Without any workspace, the profile explains how access is granted.
  homeUrl(): Observable<string> {
    return this.workspaces(true).pipe(
      map((workspaces) => {
        const last = this.stored()?.url;
        return workspaces.find(({ url }) => url === last)?.url ?? workspaces[0]?.url ?? accountUrl;
      }),
    );
  }

  // The venue and event used last, which the side navigation sections point to when the account is
  // elsewhere. Changes only through remember(), that is when the place changes.
  lastUsed(): LastUsed {
    const { venueId, eventId } = this.stored() ?? {};
    return { venueId, eventId };
  }

  // Called by the shell when the place changes: keeps the workspace as the start page and as the
  // venue or event its section points to.
  remember(place: WorkspacePlace | undefined): void {
    const userId = untracked(this.auth.user)?.id;
    if (!userId || !place) {
      return;
    }
    const workspace: StoredWorkspace = { ...this.stored(), ...remembered(place), userId };
    writePreference(lastWorkspaceKey, JSON.stringify(workspace));
  }

  // Only the signed-in account's own entry; another account's on the same device is ignored.
  private stored(): StoredWorkspace | undefined {
    try {
      const stored: unknown = JSON.parse(readPreference(lastWorkspaceKey) ?? 'null');
      const userId = untracked(this.auth.user)?.id;
      return isStoredWorkspace(stored) && stored.userId === userId ? stored : undefined;
    } catch {
      return undefined;
    }
  }

  private list<T>(resource: 'events' | 'venues'): Observable<readonly T[]> {
    return this.http.get<readonly T[]>(`${this.apiUrl}/${resource}`, { context: new HttpContext().set(REQUIRES_SESSION, true) });
  }
}

function toWorkspaces({ admin, events, venues }: Memberships): readonly Workspace[] {
  return [
    ...(admin ? [{ kind: 'admin', url: '/admin' } as const] : []),
    ...venues.map((venue) => ({ kind: 'venue', url: `/venues/${venue.id}`, venue }) as const),
    ...events.map((event) => ({ kind: 'event', url: `/events/${event.id}`, event }) as const),
  ];
}

function remembered(place: WorkspacePlace): Omit<StoredWorkspace, 'userId'> {
  switch (place.kind) {
    case 'admin':
      return { url: '/admin' };
    case 'venue':
      return { url: `/venues/${place.id}`, venueId: place.id };
    case 'event':
      return { url: `/events/${place.id}`, eventId: place.id };
  }
}

function isStoredWorkspace(value: unknown): value is StoredWorkspace {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { userId, url, venueId, eventId } = value as Record<string, unknown>;
  return typeof userId === 'string' && [url, venueId, eventId].every((field) => field === undefined || typeof field === 'string');
}
