import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject, untracked } from '@angular/core';
import { Observable, forkJoin, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { REQUIRES_SESSION } from '../auth/session-expired.interceptor';
import { APP_CONFIG } from '../config/app-config';
import { NavigationItem } from '../layout/navigation.types';
import { readPreference, writePreference } from '../storage/preference-storage';
import { EventMembership, Memberships, VenueMembership, Workspace } from './workspace.types';

const accountUrl = '/account';
// Portal roots that can be a start page; other shells (e.g. the account area) are not remembered.
const workspaceUrlPattern = /^\/(admin|venues\/[^/]+|events\/[^/]+)$/;
const lastWorkspaceKey = 'event-platform-last-workspace';
const noMemberships: Memberships = { admin: false, events: [], venues: [] };
const allVenuesLink: NavigationItem = { labelKey: 'navigation.allVenues', icon: 'arrow_back', path: '/venues' };
const allEventsLink: NavigationItem = { labelKey: 'navigation.allEvents', icon: 'arrow_back', path: '/events' };
const adminLink: NavigationItem = { labelKey: 'portal.admin', icon: 'arrow_back', path: '/admin' };

// Where a signed-in account can work (plan 5.1, 16.7.2): the platform admin portal and the venue
// and event portals it is a member of. Decides where "/" and sign-in land and feeds the side
// navigation (account lists and back links). The API stays the authority: a portal still checks access on open.
@Service()
export class WorkspaceService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;
  private cached?: Observable<Memberships>;

  // Cached for the navigation; pass `refresh` where current memberships matter (start page, profile).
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
        // A failed load is not cached, so the next caller tries again.
        tap({ error: () => (this.cached = undefined) }),
        shareReplay(1),
      );
    }
    return this.cached;
  }

  workspaces(refresh = false): Observable<readonly Workspace[]> {
    return this.memberships(refresh).pipe(map(toWorkspaces));
  }

  // The last workspace used, if still available; otherwise the first one (admin, venues, then events
  // by date). Without any workspace, the profile explains how access is granted. The lists
  // (/venues, /events) are not start pages: they are one click away in the side navigation.
  homeUrl(): Observable<string> {
    return this.workspaces(true).pipe(
      map((workspaces) => {
        const last = this.lastUsed();
        return workspaces.find(({ url }) => url === last)?.url ?? workspaces[0]?.url ?? accountUrl;
      }),
    );
  }

  // Link at the top of a portal's navigation back to the account's list: the venue portal returns
  // to all venues, the event portal to all events, the admin portal to the list the account has.
  // None when the account has no other workspace, e.g. a platform admin without memberships.
  backLink(portalUrl: string): Observable<NavigationItem | undefined> {
    if (!workspaceUrlPattern.test(portalUrl)) {
      return of(undefined);
    }
    return this.memberships().pipe(
      map((memberships) => {
        if (!toWorkspaces(memberships).some(({ url }) => url !== portalUrl)) {
          return undefined;
        }
        const { admin, venues, events } = memberships;
        if (portalUrl.startsWith('/venues/') && venues.length) {
          return allVenuesLink;
        }
        if (portalUrl.startsWith('/events/') && events.length) {
          return allEventsLink;
        }
        if (venues.length) {
          return allVenuesLink;
        }
        if (events.length) {
          return allEventsLink;
        }
        return admin && portalUrl !== adminLink.path ? adminLink : undefined;
      }),
    );
  }

  // Called by the shell when a page opens; only portal roots are kept.
  remember(url: string): void {
    const userId = untracked(this.auth.user)?.id;
    if (userId && workspaceUrlPattern.test(url)) {
      writePreference(lastWorkspaceKey, JSON.stringify({ userId, url }));
    }
  }

  private lastUsed(): string | null {
    try {
      const stored: unknown = JSON.parse(readPreference(lastWorkspaceKey) ?? 'null');
      const userId = untracked(this.auth.user)?.id;
      return isStoredWorkspace(stored) && stored.userId === userId ? stored.url : null;
    } catch {
      return null;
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

function isStoredWorkspace(value: unknown): value is { userId: string; url: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['userId'] === 'string' &&
    typeof (value as Record<string, unknown>)['url'] === 'string'
  );
}
