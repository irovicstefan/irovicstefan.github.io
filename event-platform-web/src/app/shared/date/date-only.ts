// Calendar dates without a time (API `DateOnly`, "yyyy-MM-dd"). Parsed as UTC midnight, so they are
// formatted with timeZone 'UTC' and never shift by a day in time zones behind UTC.

export function toDateOnly(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Local midnight of the date, for date pickers and form controls (the inverse of toDateOnly).
export function fromDateOnly(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function dateOnlyFormat(locale: string, dateStyle: Intl.DateTimeFormatOptions['dateStyle'] = 'long'): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { dateStyle, timeZone: 'UTC' });
}

export function startOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}
