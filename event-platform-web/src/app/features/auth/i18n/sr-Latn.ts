import type en from './en';

export default {
  signIn: {
    title: 'Prijava',
    intro: 'Unesite email adresu i poslaćemo vam kod. Lozinka nije potrebna.',
    email: 'Email adresa',
    emailRequired: 'Unesite email adresu.',
    sendCode: 'Pošalji kod',
    noAccount: 'Nemate nalog? Napravićemo ga pri prvoj prijavi.',
    failed: 'Prijava nije uspela',
    checkEmail: 'Proverite mejl',
    codeSent: 'Poslali smo šestocifreni kod na',
    codeHint: 'Važi 10 minuta. Možete se prijaviti i linkom iz istog mejla.',
    code: 'Kod iz mejla',
    codeFormat: 'Unesite šest cifara iz mejla.',
    submit: 'Prijavi se',
    resend: 'Pošalji novi kod',
    resendIn: 'Novi kod za {{ seconds }} s',
    changeEmail: 'Druga adresa',
    spamHint: 'Nema mejla? Proverite folder za neželjenu poštu ili pošaljite novi kod.',
  },
  signInLink: {
    title: 'Prijava',
    signingIn: 'Prijavljujemo vas…',
    newCode: 'Zatraži novi kod',
  },
  signInName: {
    title: 'Kako da vas zovemo?',
    intro: 'Ime vide ljudi sa kojima radite, na primer u timu ili u pozivu.',
    name: 'Ime i prezime',
    required: 'Unesite ime.',
    hint: 'Kasnije ga možete promeniti u profilu.',
    failed: 'Ime nije sačuvano',
    continue: 'Nastavi',
    signedInAs: 'Prijavljeni ste kao {{ email }}',
  },
  problems: {
    invalidEmail: 'Unesite ispravnu email adresu.',
    codeInvalid: 'Kod je pogrešan, iskorišćen ili je istekao. Proverite ga ili pošaljite novi.',
    linkInvalid: 'Ovaj link za prijavu je iskorišćen, zamenjen ili je istekao. Zatražite novi kod.',
    botCheck: 'Provera da niste bot nije prošla. Pokušajte ponovo.',
    locked: 'Previše pogrešnih kodova za ovu adresu. Pokušajte ponovo za sat vremena.',
    tooSoon: 'Kod je upravo poslat. Sačekajte minut pre nego što zatražite novi.',
    rateLimited: 'Previše pokušaja prijave. Pokušajte ponovo kasnije.',
    emailUnavailable: 'Mejl sa kodom trenutno ne može da se pošalje. Pokušajte ponovo za minut.',
    accountDisabled: 'Vaš nalog je deaktiviran. Obratite se podršci.',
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
    accountHint: 'Nemate nalog? Napravićemo ga pri prvoj prijavi.',
    signInToAccept: 'Prijavite se i prihvatite',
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
