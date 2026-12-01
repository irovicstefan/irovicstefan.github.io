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
    intro: 'Nalog vam treba da prihvatite poziv restorana ili da svoj objekat povežete kao partnerski.',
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
    title: 'Pozvani ste',
    message: '{{ venue }} vas poziva da na Event Platform pripremite svoj događaj.',
    messageNoVenue: 'Pozvani ste da na Event Platform pripremite događaj.',
    messageCollaborator: '{{ name }} vas poziva da zajedno na Event Platform pripremate događaj.',
    event: 'Događaj',
    date: 'Datum',
    venue: 'Objekat',
    detail:
      'Prihvatanjem postajete vlasnik događaja: uređujete goste, raspored i stranicu za goste i možete da pozovete saradnike. Link važi do {{ date }} i može se iskoristiti jednom.',
    messageVenueTeam: '{{ name }} vas poziva u tim objekta {{ venue }} na Event Platform.',
    acceptedVenue: 'Poziv je prihvaćen. Dobrodošli u tim objekta.',
    venueDetail: {
      owner:
        'Prihvatanjem postajete vlasnik objekta: upravljate događajima, pozivate organizatore i upravljate timom. Link važi do {{ date }} i može se iskoristiti jednom.',
      coordinator:
        'Prihvatanjem postajete koordinator objekta i vidite njegove događaje. Link važi do {{ date }} i može se iskoristiti jednom.',
    },
    role: 'Vaša uloga',
    collaboratorDetail: {
      owner:
        'Prihvatanjem postajete vlasnik događaja, sa istim pravima kao onaj ko vas je pozvao. Link važi do {{ date }} i može se iskoristiti jednom.',
      editor:
        'Prihvatanjem možete da uređujete goste, raspored i ostale delove događaja. Link važi do {{ date }} i može se iskoristiti jednom.',
      viewer: 'Prihvatanjem vidite događaj, bez izmena. Link važi do {{ date }} i može se iskoristiti jednom.',
    },
    accept: 'Prihvati poziv',
    accepted: 'Poziv je prihvaćen. Dobrodošli u svoj događaj.',
    acceptError: 'Poziv nije prihvaćen',
    signedInAs: 'Prijavljeni ste kao {{ name }} ({{ email }}).',
    signInToAccept: 'Prijavite se i prihvatite',
    noAccount: 'Još nemate nalog?',
    register: 'Napravite nalog',
    notFound: 'Link za poziv nije ispravan',
    notFoundText: 'Proverite da li ste otvorili ceo link ili zatražite novi od onoga ko vas je pozvao.',
    loadError: 'Poziv nije učitan',
    home: 'Na početnu stranicu',
    myEvents: 'Moji događaji',
    status: {
      accepted: {
        title: 'Poziv je već prihvaćen',
        text: 'Ovaj link je već iskorišćen. Ako ste ga vi prihvatili, događaj je među vašim događajima.',
      },
      revoked: {
        title: 'Poziv je opozvan',
        text: 'Ovaj link više ne važi. Zatražite novi link od onoga ko vas je pozvao.',
      },
      expired: {
        title: 'Poziv je istekao',
        text: 'Ovaj link više ne važi. Zatražite novi link od onoga ko vas je pozvao.',
      },
    },
  },
} satisfies typeof en;
