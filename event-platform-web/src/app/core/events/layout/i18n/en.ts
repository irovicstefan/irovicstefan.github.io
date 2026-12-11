// Texts of an event's layout (scope "eventLayout"): the venue's and the admin's screens of the event's
// copy of a hall scheme, which register the scope in their routes.
export default {
  title: 'Event layout',
  back: 'Back to the event',
  loadError: 'The layout could not be loaded',
  section: 'Hall and layout',
  sectionIntro: 'The event has its own copy of the hall scheme: changes to the hall later do not change it.',
  summary: 'Tables: {{ tables }} · seats: up to {{ seats }}',
  hall: 'Hall',
  noHall: 'No hall chosen yet',
  noHallText: 'Choose the hall of this event. The event gets its own copy of the hall scheme, which you can then adapt.',
  noHallReader: 'A venue owner chooses the hall of this event.',
  chooseHall: 'Choose hall',
  changeHall: 'Change hall',
  hallIntro: 'The copy belongs to this event; changes to the hall itself do not change it.',
  changeText: 'Another hall replaces this layout with its scheme; the changes made for this event are lost.',
  saveFirst: 'Save or discard the layout changes first.',
  newer: {
    title: 'The hall scheme was changed',
    text: 'The scheme of "{{ name }}" was saved after this event took its copy.',
  },
  retake: {
    title: 'Take the new scheme of "{{ name }}"?',
    message:
      'Tables get their place and seats from the hall again, and tables added only for this event are removed. Tables the organizer does not use, and their names for the event, stay as they are.',
    confirm: 'Take the new scheme',
    done: 'The new scheme of "{{ name }}" was taken.',
  },
  copied: 'The event now uses the hall "{{ name }}".',
  saved: 'Layout saved.',
  markedUnused: 'Table {{ name }} is marked as not used.',
  markedUsed: 'Table {{ name }} is used again.',
  dialog: {
    title: { choose: 'Choose hall', change: 'Change hall' },
    intro: {
      choose: 'The event gets its own copy of the hall scheme. Changes to the hall later do not change it.',
      change:
        'The chosen hall replaces this layout with its own scheme; the changes made for this event are lost. Choosing the same hall takes its newest scheme.',
    },
    placeholder: 'Choose a hall',
    option: '{{ name }} · tables: {{ tables }}, seats: up to {{ seats }}',
    required: 'Choose a hall.',
    loadError: 'The halls could not be loaded',
    noHalls: 'The venue has no halls yet. Add one under "Halls & layouts" first.',
    error: 'The hall was not chosen',
    submit: { choose: 'Choose hall', change: 'Change hall' },
  },
};
