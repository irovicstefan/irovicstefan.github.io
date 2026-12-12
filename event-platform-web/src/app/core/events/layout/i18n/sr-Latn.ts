import type en from './en';

export default {
  back: 'Nazad na događaj',
  loadError: 'Sala nije učitana',
  notFound: 'Ova sala više nije u događaju',
  notFoundText: 'Vlasnik objekta ju je u međuvremenu uklonio iz događaja.',
  section: 'Sale',
  sectionIntro: 'Događaj ima sopstvenu kopiju šeme svake sale: kasnije izmene sale je ne menjaju.',
  summary: 'Stolovi u upotrebi: {{ used }} od {{ total }} · mesta: do {{ seats }}',
  hall: 'Sala',
  noHallText:
    'Dodajte sale ovog događaja, npr. oba sprata. Događaj dobija sopstvenu kopiju šeme svake sale, koju zatim možete da prilagodite.',
  noHallReader: 'Sale ovog događaja dodaje vlasnik objekta.',
  addHall: 'Dodaj salu',
  actionsFor: 'Akcije za {{ name }}',
  added: 'Sala „{{ name }}“ je dodata događaju.',
  hallIntro: 'Kopija pripada ovom događaju; izmene same sale je ne menjaju.',
  deleted: 'Obrisana iz objekta; ovaj događaj zadržava kopiju.',
  deletedIntro: 'Sala je obrisana iz objekta; ovaj događaj zadržava svoju kopiju, koju i dalje možete da prilagodite.',
  saveFirst: 'Prvo sačuvajte ili odbacite izmene rasporeda.',
  newer: {
    title: 'Šema sale je izmenjena',
    action: 'Nova šema sale',
    text: 'Sala je sačuvana posle kopije za ovaj događaj. Stolovi koje organizator ne koristi i njihovi nazivi ostaju.',
  },
  retake: {
    title: 'Preuzeti novu šemu sale „{{ name }}“?',
    message:
      'Stolovi ponovo dobijaju položaj i broj mesta iz sale, a stolovi dodati samo za ovaj događaj se uklanjaju. Stolovi koje organizator ne koristi i njihovi nazivi za događaj ostaju kakvi jesu.',
    confirm: 'Preuzmi novu šemu',
    done: 'Preuzeta je nova šema sale „{{ name }}“.',
  },
  remove: {
    section: 'Uklanjanje',
    action: 'Ukloni iz događaja',
    text: 'Kopija ove sale za događaj briše se sa stolovima i izborima organizatora; sama sala ostaje.',
    title: 'Ukloniti „{{ name }}“ iz događaja?',
    message:
      'Kopija ove sale za događaj briše se sa stolovima, nazivima stolova koje je dao organizator i stolovima koje ne koristi. Sama sala ostaje; možete je ponovo dodati sa njenom trenutnom šemom.',
    done: 'Sala „{{ name }}“ je uklonjena iz događaja.',
  },
  saved: 'Raspored je sačuvan.',
  dialog: {
    title: 'Dodavanje sale',
    intro: 'Događaj dobija sopstvenu kopiju šeme sale. Kasnije izmene sale je ne menjaju.',
    placeholder: 'Izaberite salu',
    option: '{{ name }} · stolovi: {{ tables }}, mesta: do {{ seats }}',
    required: 'Izaberite salu.',
    loadError: 'Sale nisu učitane',
    noHalls: 'Objekat još nema sala. Prvo dodajte salu u stavci „Sale i rasporedi“.',
    allAdded: 'Sve sale objekta su već u ovom događaju.',
    error: 'Sala nije dodata',
  },
} satisfies typeof en;
