// Prototype only: synthetic sample data for the clickable flow until the API exists.
// Never put real guest data here.

export type PrototypeMeal = 'standard' | 'vegetarian' | 'vegan' | 'child';
export type StaffRole = 'reception' | 'kitchen';

export interface PrototypeEvent {
  readonly id: string;
  readonly name: string;
  readonly date: string;
  readonly venue: string;
  readonly organizer: string;
  readonly tableCount: number;
}

export interface PrototypeGuest {
  readonly name: string;
  readonly table: number;
  readonly meal: PrototypeMeal;
}

export const prototypeMeals: readonly PrototypeMeal[] = ['standard', 'vegetarian', 'vegan', 'child'];

export const prototypeEvents: readonly PrototypeEvent[] = [
  { id: 'demo', name: 'Proslava 40. rođendana', date: '2027-06-12', venue: 'Restoran Lipa', organizer: 'Jelena Marković', tableCount: 4 },
  { id: 'demo-krstenje', name: 'Krštenje', date: '2027-09-05', venue: 'Restoran Lipa', organizer: 'Milica Stojanović', tableCount: 3 },
];

export function isPrototypeEvent(eventId: string): boolean {
  return prototypeEvents.some(({ id }) => id === eventId);
}

// The prototype venue at /venues/demo, shown as its owner sees it.
export const prototypeVenueId = 'demo';

export function isPrototypeVenue(venueId: string): boolean {
  return venueId === prototypeVenueId;
}

const demoGuests: readonly PrototypeGuest[] = [
  { name: 'Jelena Marković', table: 1, meal: 'standard' },
  { name: 'Nikola Đorđević', table: 1, meal: 'vegetarian' },
  { name: 'Ana Popović', table: 1, meal: 'standard' },
  { name: 'Marko Nikolić', table: 1, meal: 'standard' },
  { name: 'Milica Stojanović', table: 2, meal: 'vegan' },
  { name: 'Luka Stojanović', table: 2, meal: 'child' },
  { name: 'Teodora Lazić', table: 2, meal: 'standard' },
  { name: 'Filip Tomić', table: 2, meal: 'child' },
  { name: 'Ivana Pavlović', table: 3, meal: 'standard' },
  { name: 'Vuk Petrović', table: 3, meal: 'vegetarian' },
  { name: 'Sara Kovačević', table: 3, meal: 'vegan' },
  { name: 'Dragan Ilić', table: 4, meal: 'standard' },
  { name: 'Mina Ristić', table: 4, meal: 'standard' },
  { name: 'Ognjen Savić', table: 4, meal: 'vegetarian' },
];

const guestsByEvent: Readonly<Record<string, readonly PrototypeGuest[]>> = {
  demo: demoGuests,
  'demo-krstenje': demoGuests.slice(0, 9),
};

export function prototypeEvent(eventId: string): PrototypeEvent {
  return prototypeEvents.find(({ id }) => id === eventId) ?? { ...prototypeEvents[0], id: eventId };
}

export function prototypeGuests(eventId: string): readonly PrototypeGuest[] {
  return guestsByEvent[eventId] ?? demoGuests;
}

// Staff links of the demo event. The real API issues random, revocable tokens per event and role.
export const prototypeStaffLinks: Readonly<Record<string, { readonly eventId: string; readonly role: StaffRole }>> = {
  'doc-7Fq2': { eventId: 'demo', role: 'reception' },
  'kuh-3Xm9': { eventId: 'demo', role: 'kitchen' },
};
export const prototypeStaffPin = '4826';
