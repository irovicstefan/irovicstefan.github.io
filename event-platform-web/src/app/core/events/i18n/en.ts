// Texts of the event draft dialog (scope "eventDraft"), shared by the venue and admin portals, which
// register the scope in their routes.
export default {
  title: { create: 'New event', edit: 'Edit event' },
  intro: {
    create:
      'Create a draft for a booked celebration, then invite its organizer by email. The organizer becomes the event owner and prepares guests and seating.',
    edit: 'You can change the name until the organizer accepts the invitation, and the date at any time. An invitation already sent keeps working.',
    editOwned:
      'The organizer manages the event and its name. The date is agreed with you, so you change it here. The organizer and their team see it right away, and the event owners get an email about the new date.',
  },
  venue: 'Venue',
  venuePlaceholder: 'Choose an active venue',
  venueRequired: 'Choose a venue.',
  venuesLoadError: 'The venues could not be loaded',
  noVenues: 'No active venue yet. Create or activate a venue first.',
  name: 'Event name',
  nameHint: 'Any name, e.g. "Ana and Marko – wedding" or "40th birthday".',
  nameRequired: 'Enter the event name.',
  nameOwned: 'The organizer changes the name.',
  date: 'Date',
  openCalendar: 'Open calendar',
  dateRequired: 'Choose the date.',
  dateInvalid: 'Enter a valid date.',
  datePast: 'The date cannot be in the past.',
  hall: 'Halls',
  hallLater: 'Choose later',
  hallOption: '{{ name }} · seats: up to {{ seats }}',
  hallHint: 'One or several, e.g. two floors. The event gets its own copy of each hall scheme; you can also add halls on the event page.',
  onlyHall: "Hall: {{ name }}, the venue's only hall. The event gets its own copy of its scheme.",
  hallsLoadError: 'The halls could not be loaded; add them later on the event page.',
  organizerEmail: 'Organizer email',
  organizerEmailHint: 'Optional. We email the invitation right away; you can also invite the organizer later.',
  error: { create: 'The event was not created', edit: 'The event was not saved' },
  submit: { create: 'Create event', edit: 'Save changes' },
  created: 'Event "{{ name }}" created. Now invite its organizer.',
  createdInvited: 'Event "{{ name }}" created and the invitation sent to {{ email }}.',
  createdNotSent: 'Event "{{ name }}" created, but the invitation email could not be sent. Send it again in the organizer section.',
  createdNotInvited: 'Event "{{ name }}" created, but the organizer was not invited. {{ reason }}',
  saved: 'Event saved.',
  // The organizer section while nobody owns the event and no invitation is pending.
  noOrganizer: 'The organizer has not been invited yet.',
};
