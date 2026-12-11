import type en from './en';

export default {
  title: 'Raspored za događaj',
  back: 'Nazad na događaj',
  loadError: 'Raspored nije učitan',
  section: 'Sala i raspored',
  sectionIntro: 'Događaj ima sopstvenu kopiju šeme sale: kasnije izmene sale je ne menjaju.',
  summary: 'Stolovi: {{ tables }} · mesta: do {{ seats }}',
  hall: 'Sala',
  noHall: 'Sala još nije izabrana',
  noHallText: 'Izaberite salu ovog događaja. Događaj dobija sopstvenu kopiju šeme sale, koju zatim možete da prilagodite.',
  noHallReader: 'Salu ovog događaja bira vlasnik objekta.',
  chooseHall: 'Izaberi salu',
  changeHall: 'Promeni salu',
  hallIntro: 'Kopija pripada ovom događaju; izmene same sale je ne menjaju.',
  changeText: 'Druga sala zamenjuje ovaj raspored svojom šemom; izmene napravljene za ovaj događaj se gube.',
  saveFirst: 'Prvo sačuvajte ili odbacite izmene rasporeda.',
  newer: {
    title: 'Šema sale je izmenjena',
    text: 'Šema sale „{{ name }}“ sačuvana je posle kopije za ovaj događaj.',
  },
  retake: {
    title: 'Preuzeti novu šemu sale „{{ name }}“?',
    message:
      'Stolovi ponovo dobijaju položaj i broj mesta iz sale, a stolovi dodati samo za ovaj događaj se uklanjaju. Stolovi koje organizator ne koristi i njihovi nazivi za događaj ostaju kakvi jesu.',
    confirm: 'Preuzmi novu šemu',
    done: 'Preuzeta je nova šema sale „{{ name }}“.',
  },
  copied: 'Događaj sada koristi salu „{{ name }}“.',
  saved: 'Raspored je sačuvan.',
  markedUnused: 'Sto {{ name }} je označen da se ne koristi.',
  markedUsed: 'Sto {{ name }} se ponovo koristi.',
  dialog: {
    title: { choose: 'Izbor sale', change: 'Promena sale' },
    intro: {
      choose: 'Događaj dobija sopstvenu kopiju šeme sale. Kasnije izmene sale je ne menjaju.',
      change:
        'Izabrana sala zamenjuje ovaj raspored svojom šemom; izmene napravljene za ovaj događaj se gube. Izbor iste sale preuzima njenu najnoviju šemu.',
    },
    placeholder: 'Izaberite salu',
    option: '{{ name }} · stolovi: {{ tables }}, mesta: do {{ seats }}',
    required: 'Izaberite salu.',
    loadError: 'Sale nisu učitane',
    noHalls: 'Objekat još nema sala. Prvo dodajte salu u stavci „Sale i rasporedi“.',
    error: 'Sala nije izabrana',
    submit: { choose: 'Izaberi salu', change: 'Promeni salu' },
  },
} satisfies typeof en;
