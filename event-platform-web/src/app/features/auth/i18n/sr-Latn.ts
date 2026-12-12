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
    codeSentEarlier: 'Malopre smo poslali šestocifreni kod na',
    codeHint: 'Važi 10 minuta. Možete se prijaviti i linkom iz istog mejla.',
    code: 'Kod iz mejla',
    codeFormat: 'Unesite šest cifara iz mejla.',
    submit: 'Prijavi se',
    resend: 'Pošalji novi kod',
    resendIn: 'Novi kod za {{ seconds }} s',
    changeEmail: 'Druga adresa',
    spamHint: 'Nema mejla? Proverite folder za neželjenu poštu ili pošaljite novi kod.',
  },
  turnstile: {
    unavailable: 'Bezbednosna provera se nije učitala',
    unavailableText:
      'Za slanje koda potrebna je kratka provera da niste bot. Proverite vezu ili isključite blokator reklama za ovu stranicu, pa pokušajte ponovo.',
  },
  signInLink: {
    title: 'Prijava',
    intro: 'Nastavite da biste se prijavili na ovom uređaju.',
    confirm: 'Prijavi se',
    replaces: 'Na ovom uređaju ste prijavljeni kao {{ account }}. Prijava ovim linkom zamenjuje tu prijavu.',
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
      'Prihvatanjem postajete vlasnik događaja: uređujete goste, raspored i stranicu za goste i možete da pozovete saradnike. Poziv važi do {{ date }} i može se iskoristiti jednom.',
    messageVenueTeam: '{{ name }} vas poziva u tim objekta {{ venue }} na Event Platform.',
    acceptedVenue: 'Poziv je prihvaćen. Dobrodošli u tim objekta.',
    venueDetail: {
      owner:
        'Prihvatanjem postajete vlasnik objekta: upravljate događajima, pozivate organizatore i upravljate timom. Poziv važi do {{ date }} i može se iskoristiti jednom.',
      coordinator:
        'Prihvatanjem postajete koordinator objekta i vidite njegove događaje. Poziv važi do {{ date }} i može se iskoristiti jednom.',
    },
    role: 'Vaša uloga',
    collaboratorDetail: {
      owner:
        'Prihvatanjem postajete vlasnik događaja, sa istim pravima kao onaj ko vas je pozvao. Poziv važi do {{ date }} i može se iskoristiti jednom.',
      editor:
        'Prihvatanjem možete da uređujete goste, raspored i ostale delove događaja. Poziv važi do {{ date }} i može se iskoristiti jednom.',
      viewer: 'Prihvatanjem vidite događaj, bez izmena. Poziv važi do {{ date }} i može se iskoristiti jednom.',
    },
    accept: 'Prihvati poziv',
    accepted: 'Poziv je prihvaćen. Dobrodošli u svoj događaj.',
    acceptError: 'Poziv nije prihvaćen',
    signedInAs: 'Prijavljeni ste kao {{ name }} ({{ email }}).',
    accountHint: 'Nemate nalog? Napravićemo ga pri prvoj prijavi.',
    invitedAddress: 'Poziv je poslat na {{ email }}. Prijavite se tom adresom da biste ga prihvatili.',
    wrongAccount: {
      title: 'Ovaj poziv je za drugu adresu',
      text: 'Poslat je na {{ email }}, a prijavljeni ste kao {{ current }}. Prijavite se pozvanom adresom da biste ga prihvatili.',
      action: 'Prijavi se drugom adresom',
    },
    signInToAccept: 'Prijavite se i prihvatite',
    notFound: 'Link za poziv nije ispravan',
    notFoundText: 'Proverite da li ste otvorili ceo link ili zatražite novi od onoga ko vas je pozvao.',
    loadError: 'Poziv nije učitan',
    home: 'Na početnu stranicu',
    myWorkspaces: 'Otvori moje radne prostore',
    status: {
      accepted: {
        title: 'Poziv je već prihvaćen',
        text: 'Ovaj link je već iskorišćen. Ako ste ga vi prihvatili, događaj ili objekat je među vašim radnim prostorima.',
      },
      revoked: {
        title: 'Poziv je opozvan',
        text: 'Ovaj link više ne važi. Zatražite novi poziv od onoga ko vas je pozvao.',
      },
      expired: {
        title: 'Poziv je istekao',
        text: 'Ovaj link više ne važi. Zatražite novi poziv od onoga ko vas je pozvao.',
      },
    },
  },
} satisfies typeof en;
