import type en from './en';

export default {
  columns: {
    name: 'Naziv',
    date: 'Datum',
    city: 'Grad',
    role: 'Vaša uloga',
  },
  events: {
    intro: 'Događaji koje organizujete ili pomažete da se pripreme. Otvorite događaj da nastavite.',
    empty: 'Još nema događaja',
  },
  venues: {
    intro: 'Objekti u kojima radite. Otvorite objekat da upravljate događajima, salama i osobljem.',
    empty: 'Još nema objekata',
  },
  loadError: 'Učitavanje događaja i objekata nije uspelo',
  accountDisabled: 'Nalog je deaktiviran. Obratite se podršci.',
} satisfies typeof en;
