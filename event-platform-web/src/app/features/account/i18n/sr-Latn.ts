import type en from './en';

export default {
  signOutOthers: {
    text: 'Svaki uređaj ostaje prijavljen 30 dana od poslednjeg korišćenja. Ako ste negde ostali prijavljeni, ovim odjavljujete sve druge uređaje; ovaj ostaje prijavljen.',
    title: 'Odjaviti sve druge uređaje?',
    message: 'Svi drugi uređaji moraju ponovo da se prijave novim kodom; ovaj ostaje prijavljen.',
    confirm: 'Odjavi sve druge uređaje',
    done: 'Svi drugi uređaji su odjavljeni.',
  },
  intro: 'Podaci vašeg naloga.',
  signIn: 'Prijava',
  details: 'Nalog',
  detailsText: 'Ime vide ljudi sa kojima radite.',
  name: 'Ime i prezime',
  nameRequired: 'Unesite ime.',
  nameSaved: 'Ime je sačuvano.',
  email: 'Email',
  emailHint: 'Email adresom se prijavljujete; za sada ne može da se promeni.',
  noAccessTitle: 'Još nemate pristup nijednom događaju ni objektu',
  noAccessText:
    'Kada vas objekat pozove da pripremite svoj događaj, ili vas neko pozove u tim, otvorite link iz mejla sa pozivom. Pristup dobijate ovim nalogom.',
  accessLoadError: 'Vaši događaji i objekti nisu učitani',
} satisfies typeof en;
