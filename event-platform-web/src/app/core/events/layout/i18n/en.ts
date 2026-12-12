// Texts of an event's halls (scope "eventLayout"): the venue's and the admin's screens of the event's
// copies of hall schemes, which register the scope in their routes.
export default {
  back: 'Back to the event',
  loadError: 'The hall could not be loaded',
  notFound: 'This hall is no longer in the event',
  notFoundText: 'A venue owner removed it from the event meanwhile.',
  section: 'Halls',
  sectionIntro: 'The event has its own copy of each hall scheme: later changes to a hall do not change it.',
  summary: 'Tables in use: {{ used }} of {{ total }} · seats: up to {{ seats }}',
  hall: 'Hall',
  noHallText: 'Add the halls of this event, e.g. both floors. The event gets its own copy of each hall scheme, which you can then adapt.',
  noHallReader: 'A venue owner adds the halls of this event.',
  addHall: 'Add hall',
  actionsFor: 'Actions for {{ name }}',
  added: '"{{ name }}" was added to the event.',
  hallIntro: 'The copy belongs to this event; changes to the hall itself do not change it.',
  // A hall the venue deleted after the event took its copy.
  deleted: 'Deleted from the venue; this event keeps its copy.',
  deletedIntro: 'The hall was deleted from the venue; this event keeps its copy, which you can still adapt.',
  saveFirst: 'Save or discard the layout changes first.',
  // Guests seated at tables of the hall (plan 8.5).
  hasGuests: 'Guests are seated at its tables, so it stays in the event.',
  guestsSeated:
    'The organizer has seated guests in this hall, so its copy stays: it is not taken again, reset or removed. Tables with guests can still be moved.',
  newer: {
    title: 'The hall scheme was changed',
    action: 'New hall scheme',
    text: 'The hall was saved after this event took its copy. Tables the organizer does not use, and their names, stay.',
  },
  retake: {
    title: 'Take the new scheme of "{{ name }}"?',
    message:
      'Tables get their place and seats from the hall again, and tables added only for this event are removed. Tables the organizer does not use, and their names for the event, stay as they are.',
    confirm: 'Take the new scheme',
    done: 'The new scheme of "{{ name }}" was taken.',
  },
  // The bottom section: undoing the event's changes to the copy, and removing the hall.
  dangerSection: 'Reset and remove',
  reset: {
    action: 'Reset to hall scheme',
    text: "Undoes this event's changes to the copy. The organizer's table names and tables left out stay.",
    title: 'Reset "{{ name }}" to the hall scheme?',
    message:
      "Tables get their place and seats from the hall again, tables removed for this event come back and tables added only for this event are removed. The organizer's names for the tables that stay, and the tables they left out, stay as they are.",
    confirm: 'Reset',
    done: '"{{ name }}" was reset to the hall scheme.',
  },
  remove: {
    action: 'Remove from event',
    text: "The event's copy of this hall is deleted with its tables and the organizer's choices; the hall itself stays.",
    title: 'Remove "{{ name }}" from the event?',
    message:
      "The event's copy of this hall is deleted with its tables, the organizer's table names and the tables left out. The hall itself stays; you can add it again with its current scheme.",
    done: '"{{ name }}" was removed from the event.',
  },
  saved: 'Layout saved.',
  dialog: {
    title: 'Add hall',
    intro: 'The event gets its own copy of the hall scheme. Later changes to the hall do not change it.',
    placeholder: 'Choose a hall',
    option: '{{ name }} · tables: {{ tables }}, seats: up to {{ seats }}',
    required: 'Choose a hall.',
    loadError: 'The halls could not be loaded',
    noHalls: 'The venue has no halls yet. Add one under "Halls & layouts" first.',
    allAdded: 'Every hall of the venue is already in this event.',
    error: 'The hall was not added',
  },
};
