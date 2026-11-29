import type en from './en';

export default {
  errors: {
    title: 'Prijava nije uspela',
    cancelled: 'Prijava je otkazana. Možete pokušati ponovo.',
    unavailable: 'Prijava trenutno nije dostupna. Pokušajte kasnije.',
    unverified: 'Potvrdite email preko linka iz pošte, pa se prijavite ponovo.',
    disabled: 'Nalog je deaktiviran. Obratite se podršci.',
    failed: 'Nismo uspeli da završimo prijavu. Pokušajte ponovo.',
  },
  login: {
    title: 'Prijava',
    intro: 'Nastavite preko Google-a ili uz email i lozinku.',
    submit: 'Prijavi se',
    forgot: 'Zaboravili ste lozinku?',
    noAccount: 'Još nemate nalog?',
    register: 'Napravite nalog',
  },
  register: {
    title: 'Napravite nalog',
    intro: 'Priprema događaja je besplatna. Plaćate jednom po događaju, kada ga aktivirate za restoran i goste.',
    submit: 'Napravi nalog',
    haveAccount: 'Već imate nalog?',
    signIn: 'Prijavite se',
  },
  forgot: {
    title: 'Zaboravljena lozinka',
    intro: 'Otvorite stranicu za prijavu i izaberite Zaboravljena lozinka da biste je promenili.',
    submit: 'Otvori stranicu za prijavu',
    back: 'Nazad na prijavu',
  },
  invite: {
    prototypeNote: 'Primer poziva. Ne dodeljuje pristup događaju.',
    title: 'Pozvani ste',
    message: '{{ venue }} vas poziva da na Event Platform pripremite događaj „{{ event }}“.',
    detail: 'Vi uređujete goste, raspored i stranicu za goste; restoran vidi raspored koji potvrdite.',
    accept: 'Prihvati poziv',
    noAccount: 'Još nemate nalog? Prvo ga napravite, pa prihvatite poziv.',
    register: 'Napravite nalog',
  },
} satisfies typeof en;
