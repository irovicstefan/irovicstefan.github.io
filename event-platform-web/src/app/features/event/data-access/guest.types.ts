// The guest list of an event (plan 8.4), as the API sends it.

export const guestCategories = ['adult', 'child', 'baby', 'crew'] as const;
export type GuestCategory = (typeof guestCategories)[number];

// Kept by hand by the organizer until RSVP (phase 2).
export const guestStatuses = ['expected', 'unknown', 'notComing'] as const;
export type GuestStatus = (typeof guestStatuses)[number];

export const guestMeals = ['notChosen', 'standard', 'vegetarian', 'vegan', 'children', 'other'] as const;
export type GuestMeal = (typeof guestMeals)[number];

// The limits of the API (Guest.Max*Length).
export const guestLimits = { name: 120, mealNote: 120, note: 500 } as const;

export interface GuestDetails {
  readonly name: string;
  readonly category: GuestCategory;
  readonly status: GuestStatus;
  readonly needsSeat: boolean;
  readonly needsMeal: boolean;
  // "notChosen" when the guest needs no meal; the note only with "other".
  readonly meal: GuestMeal;
  readonly mealNote: string | null;
  // Shown to the venue once it sees the list; the private note only to the event's team.
  readonly venueNote: string | null;
  readonly privateNote: string | null;
}

export interface Guest extends GuestDetails {
  readonly id: string;
  // The table (an item of one of the event's halls) the guest sits at; a guest not coming has none.
  readonly tableId: string | null;
}

// The meals of one menu for the guests coming; `unsure` of them have not said yet whether they come.
export interface GuestMealCount {
  readonly meal: GuestMeal;
  readonly count: number;
  readonly unsure: number;
}

// Invited are the guests without crew; a guest who is not coming takes no seat and no meal. Crew are
// counted apart (crew coming, their meals), but their seats are in `seats`. `meals` lists only the menus
// someone has, "notChosen" included; `withoutMeal` are guests coming who need none (a baby). `unseated`
// are the seats of guests coming who are at no table yet.
export interface GuestCounts {
  readonly invited: number;
  readonly expected: number;
  readonly unknown: number;
  readonly notComing: number;
  readonly crew: number;
  readonly seats: number;
  readonly meals: readonly GuestMealCount[];
  readonly crewMeals: number;
  readonly withoutMeal: number;
  readonly unseated: number;
}

// The whole list ordered by name; every change answers with it.
export interface GuestList {
  readonly eventId: string;
  readonly guests: readonly Guest[];
  readonly counts: GuestCounts;
  readonly guestLimit: number;
}

// A guest who is not coming has no table (the API takes it away), so they are left out of seating.
export function canBeSeated(guest: Pick<Guest, 'status'>): boolean {
  return guest.status !== 'notComing';
}

// What the app suggests for a category; the organizer changes it (e.g. a baby in a high chair).
export function guestNeedsFor(category: GuestCategory): Pick<GuestDetails, 'needsSeat' | 'needsMeal'> {
  const needed = category !== 'baby';
  return { needsSeat: needed, needsMeal: needed };
}
