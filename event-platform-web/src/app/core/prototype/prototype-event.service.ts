import { Service, signal } from '@angular/core';

const paidStorageKey = 'event-platform-prototype-paid';

// Prototype only: activation (payment) state of the demo events in this browser, so
// the flow organizer pays → venue, reception and kitchen get access can be clicked through.
// localStorage (not sessionStorage) because staff links open in a new tab, which does not share
// sessionStorage; the storage event updates tabs that are already open.
// Replaced by the event entitlement from the API (plan 7.3, 17.2).
@Service()
export class PrototypeEventService {
  private readonly paidEventIds = signal<ReadonlySet<string>>(readPaidEventIds());

  constructor() {
    window.addEventListener('storage', ({ key }) => {
      if (key === paidStorageKey) {
        this.paidEventIds.set(readPaidEventIds());
      }
    });
  }

  isPaid(eventId: string): boolean {
    return this.paidEventIds().has(eventId);
  }

  setPaid(eventId: string, paid: boolean): void {
    this.paidEventIds.update((ids) => {
      const next = new Set(ids);
      if (paid) {
        next.add(eventId);
      } else {
        next.delete(eventId);
      }
      return next;
    });
    writePaidEventIds(this.paidEventIds());
  }
}

function readPaidEventIds(): ReadonlySet<string> {
  try {
    const stored = JSON.parse(localStorage.getItem(paidStorageKey) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function writePaidEventIds(ids: ReadonlySet<string>): void {
  try {
    localStorage.setItem(paidStorageKey, JSON.stringify([...ids]));
  } catch {
    // Not persisted; the state still applies until the page reloads.
  }
}
