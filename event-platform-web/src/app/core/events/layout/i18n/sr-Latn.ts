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
  hasGuests: 'Za njene stolove su raspoređeni gosti, pa ostaje u događaju.',
  guestsSeated:
    'Organizator je rasporedio goste u ovoj sali, pa njena kopija ostaje: ne preuzima se ponovo, ne vraća na šemu sale i ne uklanja. Stolove sa gostima i dalje možete da pomerite.',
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
  dangerSection: 'Vraćanje i uklanjanje',
  reset: {
    action: 'Vrati šemu sale',
    text: 'Poništava izmene kopije za ovaj događaj. Nazivi stolova koje je dao organizator i stolovi koje ne koristi ostaju.',
    title: 'Vratiti šemu sale „{{ name }}“?',
    message:
      'Stolovi ponovo dobijaju položaj i broj mesta iz sale, stolovi uklonjeni za ovaj događaj se vraćaju, a stolovi dodati samo za ovaj događaj se uklanjaju. Nazivi koje je organizator dao stolovima koji ostaju i stolovi koje ne koristi ostaju kakvi jesu.',
    confirm: 'Vrati',
    done: 'Vraćena je šema sale „{{ name }}“.',
  },
  remove: {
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
