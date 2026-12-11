import type en from './en';

export default {
  signOutOthers: {
    text: 'Svaki uređaj ostaje prijavljen 30 dana od poslednjeg korišćenja. Ako ste negde ostali prijavljeni, ovim odjavljujete sve druge uređaje; ovaj ostaje prijavljen.',
    title: 'Odjaviti sve druge uređaje?',
    message: 'Svi drugi uređaji moraju ponovo da se prijave novim kodom; ovaj ostaje prijavljen.',
    confirm: 'Odjavi sve druge uređaje',
    done: 'Svi drugi uređaji su odjavljeni.',
  },
  signIn: 'Prijava',
  signOut: {
    title: 'Odjava sa ovog uređaja',
    text: 'Odjavite se kada završite na deljenom ili tuđem uređaju.',
  },
  workplaces: {
    title: 'Gde radite',
    text: 'Objekti i događaji kojima imate pristup, sa vašom ulogom.',
    actionsFor: 'Akcije za {{ name }}',
  },
  leave: {
    title: 'Napustiti tim „{{ name }}”?',
    venueMessage: 'Odmah gubite pristup objektu {{ name }}. Da biste se vratili, vlasnik objekta mora ponovo da vas pozove.',
    eventMessage: 'Odmah gubite pristup događaju {{ name }}. Da biste se vratili, vlasnik događaja mora ponovo da vas pozove.',
    ownerNote: 'Tim uvek mora imati vlasnika: ako ste jedini vlasnik, prvo dodelite ulogu vlasnika drugom članu.',
    confirm: 'Napusti tim',
    leaving: 'Napuštanje tima',
    done: 'Više niste u timu „{{ name }}”.',
  },
  details: 'Nalog',
  name: 'Ime i prezime',
  nameText: 'Ime vide ljudi sa kojima radite.',
  nameRequired: 'Unesite ime.',
  nameSaved: 'Ime je sačuvano.',
  email: 'Email',
  emailHint: 'Email adresom se prijavljujete; za sada ne može da se promeni.',
  preferences: {
    title: 'Podešavanja',
    text: 'Čuvaju se na ovom uređaju.',
    language: 'Jezik',
    theme: 'Tema',
    themeText: 'Sistemska prati podešavanje uređaja.',
  },
  noAccessTitle: 'Još nemate pristup nijednom događaju ni objektu',
  noAccessText:
    'Kada vas objekat pozove da pripremite svoj događaj, ili vas neko pozove u tim, otvorite link iz mejla sa pozivom. Pristup dobijate ovim nalogom.',
  accessLoadError: 'Vaši događaji i objekti nisu učitani',
} satisfies typeof en;
