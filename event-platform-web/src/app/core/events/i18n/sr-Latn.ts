import type en from './en';

export default {
  title: { create: 'Novi događaj', edit: 'Izmena događaja' },
  intro: {
    create:
      'Napravite nacrt za zakazanu proslavu, a zatim pozovite organizatora mejlom. Organizator postaje vlasnik događaja i priprema goste i raspored.',
    edit: 'Naziv i datum možete da menjate dok organizator ne prihvati poziv. Već poslat poziv i dalje važi.',
  },
  venue: 'Objekat',
  venuePlaceholder: 'Izaberite aktivan objekat',
  venueRequired: 'Izaberite objekat.',
  venuesLoadError: 'Objekti nisu učitani',
  noVenues: 'Još nema aktivnog objekta. Prvo napravite ili aktivirajte objekat.',
  name: 'Naziv događaja',
  nameHint: 'Bilo koji naziv, npr. „Ana i Marko – venčanje“ ili „40. rođendan“.',
  nameRequired: 'Unesite naziv događaja.',
  date: 'Datum',
  openCalendar: 'Otvori kalendar',
  dateRequired: 'Izaberite datum.',
  dateInvalid: 'Unesite ispravan datum.',
  datePast: 'Datum ne može biti u prošlosti.',
  organizerEmail: 'Email organizatora',
  organizerEmailHint: 'Opciono. Poziv šaljemo odmah; organizatora možete pozvati i kasnije.',
  error: { create: 'Događaj nije napravljen', edit: 'Događaj nije sačuvan' },
  submit: { create: 'Napravi događaj', edit: 'Sačuvaj izmene' },
  created: 'Događaj „{{ name }}“ je napravljen. Sada pozovite organizatora.',
  createdInvited: 'Događaj „{{ name }}“ je napravljen, a poziv je poslat na {{ email }}.',
  createdNotSent: 'Događaj „{{ name }}“ je napravljen, ali mejl sa pozivom nije poslat. Pošaljite ga ponovo u delu Organizator.',
  createdNotInvited: 'Događaj „{{ name }}“ je napravljen, ali organizator nije pozvan. {{ reason }}',
  saved: 'Događaj je sačuvan.',
  noOrganizer: 'Organizator još nije pozvan.',
} satisfies typeof en;
