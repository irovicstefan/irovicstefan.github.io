import { readPreference, writePreference } from '../../storage/preference-storage';

// Whether tables show their seats on a scheme (editor and map), remembered per device for every hall.
// Off by default: the table labels are what people look for; the seats are always in the lists, the
// totals and the accessible names.
const showSeatsKey = 'event-platform-hall-show-seats';

export function readShowSeats(): boolean {
  return readPreference(showSeatsKey) === 'true';
}

export function writeShowSeats(show: boolean): void {
  writePreference(showSeatsKey, String(show));
}
