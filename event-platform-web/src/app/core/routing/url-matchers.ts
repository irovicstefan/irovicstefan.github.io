import { UrlMatcher } from '@angular/router';

// Route matchers for top-level route groups that own several unrelated paths. They consume
// nothing, so the group's child routes declare the full paths. A group's code is loaded only
// when one of its paths is requested, never for other URLs (e.g. the guest page).

// Matches when the first URL segment is one of `paths`; '' matches the root URL.
export function firstSegmentIn(...paths: readonly string[]): UrlMatcher {
  const allowed = new Set(paths);
  return (segments) => (allowed.has(segments[0]?.path ?? '') ? { consumed: [] } : null);
}

// Matches only these exact paths, e.g. 'events' and 'events/new' but not 'events/:eventId'.
export function exactPaths(...paths: readonly string[]): UrlMatcher {
  const allowed = new Set(paths);
  return (segments) => (allowed.has(segments.map(({ path }) => path).join('/')) ? { consumed: [] } : null);
}
