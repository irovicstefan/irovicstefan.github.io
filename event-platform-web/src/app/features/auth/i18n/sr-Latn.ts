import type en from './en';

export default {
  prototypeNote: 'Prototip: prijava još ne proverava podatke.',
  email: 'Email',
  emailPlaceholder: 'ime@primer.rs',
  password: 'Lozinka',
  login: {
    title: 'Prijava',
    intro: 'Ovde se prijavljuju organizatori, restorani i tim platforme.',
    submit: 'Prijavi se',
    forgot: 'Zaboravili ste lozinku?',
    noAccount: 'Još nemate nalog?',
    register: 'Napravite nalog',
  },
  register: {
    title: 'Napravite nalog',
    intro: 'Priprema događaja je besplatna. Plaćate tek kada objavite stranicu za goste.',
    name: 'Ime i prezime',
    namePlaceholder: 'Ime i prezime',
    passwordHint: 'Najmanje 8 znakova',
    submit: 'Napravi nalog',
    haveAccount: 'Već imate nalog?',
    signIn: 'Prijavite se',
  },
  forgot: {
    title: 'Zaboravljena lozinka',
    intro: 'Unesite email i poslaćemo vam link za novu lozinku.',
    submit: 'Pošalji link',
    sent: 'Ako nalog sa ovim emailom postoji, link je poslat. Proverite poštu.',
    back: 'Nazad na prijavu',
  },
  invite: {
    title: 'Pozvani ste',
    message: '{{ venue }} vas poziva da na Event Platform pripremite događaj „{{ event }}“.',
    detail: 'Vi uređujete goste, raspored i stranicu za goste; restoran vidi raspored koji potvrdite.',
    accept: 'Prihvati poziv',
    noAccount: 'Još nemate nalog? Prvo ga napravite, pa prihvatite poziv.',
    register: 'Napravite nalog',
  },
} satisfies typeof en;
