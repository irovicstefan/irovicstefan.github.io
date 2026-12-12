# Event Platform — Security Review Follow-up

**Datum:** 12.12.2026.  
**Status:** Predlog za implementaciju i dopunu tehničke specifikacije  
**Kontekst:** Dodatni security review nakon Claude Code analize postojećeg izvornog koda.

## 1. Zaključak Claude Code review-a

Slažem se sa većinom Claude Code review-a. Pošto je imao pristup izvornom kodu, njegova procena konkretne implementacije ima veću težinu od prethodne analize projektne dokumentacije.

Prema njegovom pregledu, već postoje sledeće kontrole:

- OTP se čuva kao HMAC sa zasebnim ključem (`CodeSecret`).
- Pokušaji i iskorišćenje OTP-a obavljaju se u transakciji sa `FOR UPDATE` zaključavanjem reda.
- Zahtevi za istu email adresu serijalizuju se pomoću `pg_advisory_xact_lock`.
- Postojeći OTP limiti definisani su u `AuthSettings.cs`.
- Turnstile se proverava na serveru, obavezan je van Development okruženja i odbija zahtev kada servis nije dostupan.
- Sesije se proveravaju u bazi na svakom zahtevu; odjava i deaktivacija naloga deluju odmah.
- Svaka prijava pravi novu sesiju.
- `ForwardedHeaders`, `KnownProxies`, `KnownNetworks` i trajni Data Protection ključevi postoje u `Program.cs`.
- Magic link se generiše iz konfigurisanog `PublicOrigin`, a ne iz neproverenog `Host` headera.

Ove tvrdnje potiču iz Claude Code review-a. Nisu nezavisno potvrđene direktnim pregledom izvornog koda u ovom review-u.

### 1.1. Predlozi sa kojima se slažem

- **Session timeout:** 30 dana neaktivnosti i 90 dana apsolutnog trajanja za obične korisnike.
- **Admin step-up authentication:** dodatna Passkey provera samo za administrativne funkcije, umesto ograničavanja celog korisničkog naloga.
- **Magic link:** eksplicitno dugme za potvrdu prijave pre POST zahteva.
- **Brevo Free:** dovoljno za početnu produkciju, uz kontrolu kvote i isporučivosti.
- **Cloudflare Tunnel:** preferirano rešenje za zaštitu origin servera.
- **Pretraga gostiju:** normalizacija dijakritike, transliteracije, veličine slova i redosleda imena i prezimena.

Zadržati postojeći custom passwordless authentication. Nema potrebe da se za sada ponovo uvodi Auth0 za obične korisnike.

## 2. Globalni email limit — P0

Ovo treba rešiti pre produkcije, posebno zbog Brevo Free limita od 300 emailova dnevno.

| Parametar | Predlog |
|---|---:|
| Globalni limit slanja | 290 dnevno |
| Upozorenje administratoru | 200 dnevno |
| Rezervisani kapacitet za login | 50 emailova |
| Maksimum pogrešnih OTP pokušaja | Zadržati postojeće vrednosti |
| Rate limiting algoritam po IP-u | Sliding Window |

Vrednosti su predložene početne vrednosti, konfigurabilne i podložne prilagođavanju na osnovu stvarnog korišćenja. Uz ukupni limit od 290 i rezervu od 50, nekritična slanja ne treba dozvoljavati kada preostali kapacitet padne na 50 poruka. Rezerva je za autentifikaciju, ne dodatna kvota preko globalnog limita.

Globalni brojač treba čuvati u PostgreSQL-u i atomski ažurirati, tako da paralelni zahtevi ne mogu prekoračiti kvotu.

Dodatno:

- Pratiti kvotu provajdera, ne samo lokalni brojač; uskladiti reset brojača sa resetom kvote provajdera.
- Ograničiti zahteve pre pozivanja Turnstile API-ja.
- Ne slati OTP ponovo preko drugog provajdera ako je prvi već prihvatio poruku; ne raditi slepi retry kada je ishod slanja nepoznat.
- Ne isporučivati OTP iz aplikacionog reda čekanja ako je u međuvremenu istekao. Izbeći slanje kada je kvota provajdera iscrpljena, jer aplikacija ne kontroliše nužno njegov red čekanja.
- Monitoring i upozorenje moraju biti korisni i kada email kvota više nije dostupna; kritično upozorenje može ići drugim kanalom.

**Važno:** globalni limit štiti od troškova i preopterećenja, ali sam po sebi ne sprečava napadača da iscrpi raspoloživu kvotu i onemogući prijavljivanje legitimnim korisnicima. Potrebni su i postojeći limiti, bot zaštita i monitoring.

## 3. Admin Step-up Authentication — P0

Claude Code je predložio bolje rešenje od prvobitne ideje da se ograniči trajanje cele administratorske sesije. Razdvojiti običnu autentifikaciju od dodatne administrativne autorizacije.

Administrator može istovremeno biti vlasnik događaja ili član objekta. Kada koristi te funkcionalnosti, ponaša se kao običan korisnik. Dodatna provera potrebna je za pristup administraciji i administrativnim akcijama.

```mermaid
flowchart TD
    A[Email OTP / Magic Link] --> B[User Session]
    B --> C[Event / Venue Portal]
    B --> D[Passkey Step-up Verification]
    D --> E[Elevated Admin Session]
    E --> F[Admin Portal / Admin API]
```

| Parametar | Obična korisnička sesija | Dodatna admin provera |
|---|---:|---:|
| Idle timeout | 30 dana | 30 minuta |
| Absolute timeout | 90 dana | 2 sata |
| Način autentifikacije | Email OTP / Magic Link | Passkey / WebAuthn |

Vremena su predlozi, ne već usvojene ili potvrđene vrednosti. Istek dodatne admin provere ne odjavljuje korisnika iz obične sesije.

U .NET-u predlažem dve authorization politike:

- `RequireAuthenticatedUser`
- `RequireElevatedAdminSession`

### 3.1. Pravila implementacije

- Dodatna provera mora biti vezana za konkretnu serversku sesiju, ne samo za korisnički nalog.
- Svaki admin endpoint proverava aktivnu admin ulogu i važeću dodatnu proveru na serveru. UI guard nije dovoljan.
- Rotirati identifikator sesije pri podizanju privilegija, prema OWASP preporukama.
- Opoziv sesije ili uklanjanje administratorske uloge odmah poništava administrativni pristup.
- Posebno osetljive administrativne akcije mogu zahtevati svežu Passkey proveru.

### 3.2. Enrollment i recovery

Dodavanje nove administratorske Passkey autentifikacije i recovery ne smeju biti mogući samo potvrdom emaila. Time bi se poništila svrha dodatnog faktora.

Registrovati najmanje dva nezavisna autentifikatora za administratorski nalog. Definisati bezbedan inicijalni enrollment, gubitak uređaja, rezervni autentifikator i postupak oporavka naloga.

Passkey step-up treba planirati kao zasebnu funkcionalnost. Ne mora blokirati lokalni razvoj i kontrolisani pilot sa sintetičkim podacima, ali treba da bude završen pre prvog stvarnog događaja, odnosno obrade stvarnih podataka u produkciji.

## 4. Zaštita od namernog zaključavanja naloga — P0

Postojeće zaključavanje email adrese nakon pogrešnih OTP pokušaja može se zloupotrebiti da legitimnom korisniku privremeno onemogući prijavu.

Zadržati postojeće OTP limite, ali proveriti i dopuniti:

- Progresivno usporavanje pokušaja, bez nepotrebnog produžavanja blokade samo zbog novih zahteva napadača.
- Dodatna Turnstile provera kod sumnjive aktivnosti.
- Monitoring učestalog zaključavanja i neuobičajenih zahteva.
- Da li zahtev za novi kod može poništiti prethodni kod legitimnog korisnika bez odgovarajuće kontrole zloupotrebe.
- Da li zaštita funkcioniše i kod distribuiranih pokušaja sa različitih IP adresa, uz postojeće limite po email adresi.

Cilj je zadržati zaštitu od brute force napada, a smanjiti mogućnost denial-of-service napada na pojedinačan nalog.

## 5. Dodatne stvari za Claude Code security review

Ovo nisu potvrđeni propusti, već oblasti koje prethodni review nije eksplicitno pokrio. Proveriti postojeći kod i konfiguraciju pre uvođenja novih rešenja.

| Provera | Prioritet |
|---|---|
| Session fixation i rotacija sesije pri promeni privilegija | P0 |
| CSRF zaštita svih endpointa koji menjaju stanje | P0 |
| Login CSRF i neželjena promena trenutno prijavljenog naloga | P0 |
| Open redirect preko `returnUrl` | P0 |
| PostgreSQL runtime korisnik bez superuser privilegija | P0 |
| Curenje tokena kroz Caddy, Cloudflare i application logove | P0 |
| Server-side provera uloga nakon njihove promene | P0 |
| Cloudflare origin bypass i spoofing IP headera | P0 |
| Maksimalna veličina HTTP zahteva i upload fajlova | P0 |
| Ograničavanje CPU-a, RAM-a i prostora za logove | P1 |
| Docker container non-root | P1 |
| Dependency i Docker image vulnerability scanning | P1 |
| Odvojeni production i development secrets | P0 |
| Bezbedan postupak oporavka administratorskog naloga | P0 |

### 5.1. Magic link security

Prema Claude Code review-u, `sign-in-link.page.ts` trenutno šalje POST automatski u `ngOnInit`. Ovo je stvarni nedostatak identifikovan pregledom koda: security skeneri koji izvršavaju JavaScript mogu potrošiti jednokratni link.

- `GET` samo prikazuje stranicu za potvrdu prijave.
- Ne slati verifikacioni POST automatski pri inicijalizaciji Angular komponente.
- Korisnik mora eksplicitno kliknuti dugme „Prijavi se“ pre POST zahteva.
- Proveriti login CSRF i sprečiti neželjenu promenu trenutno prijavljenog naloga.
- Proveriti da su tokeni jednokratni, da ne procure u logove, analytics ili referrer i da se stranica ne kešira.
- Validirati `returnUrl`.

Eksplicitna potvrda smanjuje rizik od automatskog iskorišćavanja linka, ali ne predstavlja garanciju da nijedan automatizovani skener neće izvršiti interakciju.

### 5.2. Turnstile hardening

Prema Claude Code review-u, server-side validacija već postoji, ali ne proverava `hostname` i `action`.

- Proveriti `hostname` prema dozvoljenim produkcijskim domenima.
- Proveriti `action` prema očekivanoj akciji konkretnog endpointa.
- Zadržati obaveznu server-side validaciju i fail-closed ponašanje van Development okruženja.
- Testirati istek tokena, ponovnu upotrebu i paralelne zahteve sa istim tokenom. Turnstile token je po specifikaciji jednokratan; proveriti da aplikacija ne dozvoljava ponovljenu uspešnu akciju usled concurrency problema.

### 5.3. Cloudflare Tunnel i origin zaštita

Preferirani deployment:

```mermaid
flowchart TD
    A[Users / Internet] --> B[Cloudflare DNS / WAF / DDoS Protection]
    B --> C[Cloudflare Tunnel]
    C --> D[Caddy on Hetzner VPS]
    D --> E[ASP.NET Core + Angular]
    E --> F[(PostgreSQL - private Docker network)]
```

- Zatvoriti direktan javni pristup origin HTTP/HTTPS portovima kada se koristi Tunnel.
- Proveriti kompletan proxy chain i pravilno podešavanje `ForwardedHeaders`, `KnownProxies` i `KnownNetworks`.
- Ne verovati IP headerima koji potiču iz neproverenog izvora.
- Sliding Window rate limiting koristiti tamo gde odgovara opterećenju i ponašanju endpointa.
- Cloudflare terminira TLS na edge-u i obrađuje saobraćaj, uključujući potencijalne lične podatke. Evidentirati ga kao pružaoca usluge obrade podataka u privacy dokumentaciji i proveriti odgovarajuće ugovorne uslove.

Alternativa je Cloudflare proxied DNS (narandžasti oblak) uz firewall koji dopušta pristup origin-u samo iz Cloudflare IP opsega. Potrebno je pravilno održavati IP opsege i TLS konfiguraciju. Tunnel ostaje preferirani pristup.

## 6. Security integration testovi — P0

Ne bih insistirao na velikom test coverage-u za MVP, ali bih napravio izuzetak od trenutnog pravila da se ne pišu novi testovi kada je reč o bezbednosnim kontrolama.

Minimalni automatizovani scenariji:

| Test scenario | Očekivani rezultat |
|---|---|
| Korisnik pristupa tuđem događaju | Odbijen |
| Restoran pristupa tuđem restoranu | Odbijen |
| Viewer pokušava izmenu | Odbijen |
| Običan korisnik poziva admin API | Odbijen |
| Admin bez step-up provere poziva admin API | Odbijen |
| Paralelno iskorišćavanje istog OTP-a | Samo jedan uspešan zahtev |
| Ponovno korišćenje magic linka | Odbijeno |
| Opozvana sesija | Odbijena |
| Prekoračenje email kvote paralelnim zahtevima | Sprečeno |
| Falsifikovani proxy header | Ignorisan |

Koristiti **xUnit + Testcontainers + stvarni PostgreSQL**, jer EF Core InMemory ne može pouzdano testirati PostgreSQL zaključavanja, transakcije i concurrency ponašanje.

Ovo je predlog ograničenog security regression suite-a, ne zahtev za uvođenje velikog broja novih testova za svaku funkcionalnost.

## 7. Privremena zaštita admin portala

Dok se ne implementira sopstveni Passkey step-up, razmotriti **Cloudflare Zero Trust Access** sa MFA zaštitom administrativnih stranica i svih odgovarajućih API endpointa.

To omogućava nastavak developmenta i kontrolisanog pilota sa testnim podacima, uz dodatni sloj zaštite administracije.

- Zaštititi i `/admin/...` i sve relevantne `/api/admin/...` rute, kao i eventualne privilegovane endpointove van tih putanja.
- Proveriti da direktan pristup origin-u nije moguć.
- Cloudflare Access nije zamena za aplikacionu authorization proveru administratorske uloge.
- Trajno rešenje ostaje server-side Passkey step-up.

## 8. Guest lookup i Staff PIN security

Prema Claude Code review-u, ova dva toka još nisu implementirana, pa bezbednosne zahteve treba ugraditi u specifikaciju odgovarajuće faze.

Za pretragu gostiju:

- Tačno normalizovano poklapanje imena, bez obzira na velika i mala slova.
- Podrška za dijakritike i transliteraciju, npr. `Đorđe`, `Djordje`, `Dordje`, `Ćirić`, `Ciric`.
- Podržati obrnut redosled imena i prezimena.
- Ne vraćati kompletnu listu gostiju, javni autocomplete ili listu kandidata kod nejednoznačnog rezultata.
- Rate limiting po događaju i klijentu, uz dodatnu bot proveru kod sumnjive aktivnosti.
- Uvažiti zajednički Wi-Fi restorana, da legitimni gosti ne bi bili blokirani samo zato što dele javnu IP adresu.

Za Staff PIN:

- Link ograničen na konkretan događaj i ulogu.
- Rate limiting po linku i klijentu, zaštita od paralelnih pokušaja i kratkotrajna, opoziva sesija.
- Minimalan pristup podacima, u skladu sa ulogom dočeka ili kuhinje.

Detaljne vrednosti limita za ova dva toka definisati pre implementacije i proveriti tokom pilota.

## 9. Konačan redosled implementacije

| Faza | Zadatak |
|---|---|
| 1 | Magic link confirmation |
| 2 | Absolute session timeout |
| 3 | Global email quota i Sliding Window rate limiting |
| 4 | Turnstile hardening |
| 5 | Brevo i autentifikacija domena |
| 6 | Cloudflare Tunnel i infrastrukturna zaštita |
| 7 | Admin Passkey Step-up Authentication |
| 8 | Security integration tests |
| 9 | Guest lookup i Staff PIN security |
| 10 | Production security review |

Redosled je predlog implementacije. Security testove pisati zajedno sa odgovarajućim funkcionalnostima kada je praktično, ne čekati nužno da se završe sve prethodne faze.

### 9.1. Production checklist

- [ ] Uklonjen automatski POST sa magic link stranice.
- [ ] Uveden apsolutni rok obične sesije od 90 dana, uz idle timeout od 30 dana.
- [ ] Globalna email kvota i rezervisani kapacitet za autentifikaciju.
- [ ] Monitoring email kvote i zaštita od iscrpljivanja.
- [ ] Sliding Window IP rate limiting i provera pouzdanog proxy lanca.
- [ ] Turnstile `hostname` i `action` validacija.
- [ ] Provera zaštite od namernog zaključavanja naloga.
- [ ] Brevo produkcijska konfiguracija, autentifikacija domena i testiranje isporučivosti.
- [ ] Cloudflare Tunnel i sprečen direktan pristup origin-u.
- [ ] Passkey step-up za administraciju sa bezbednim enrollment i recovery postupkom.
- [ ] Automatizovani security integration testovi sa stvarnim PostgreSQL-om.
- [ ] Završene P0 provere iz odeljka 5.
- [ ] Zaštita Guest lookup i Staff PIN tokova kada se implementiraju.
- [ ] Završni production security review.

## 10. Zaključak

Zadržati custom passwordless authentication. Prema Claude Code pregledu, postojeća implementacija OTP autentifikacije deluje dobro projektovana i već uključuje važne kontrole za concurrency, čuvanje tajni, rate limiting i opoziv sesije.

Najvažnije je sada završiti preostale kontrole bez nepotrebnog komplikovanja arhitekture. Passkey zaštitu i kritične security testove ne odlagati nakon prvog stvarnog događaja.

Za obične korisnike zadržati jednostavan UX, dok administrativne funkcije zahtevaju dodatni, vremenski ograničen nivo autentifikacije.

**Ograničenje review-a:** izvorni kod nije direktno pregledan u ovom follow-up review-u. Nalazi o postojećoj implementaciji zasnovani su na dostavljenom Claude Code review-u. Dodatne stavke treba tretirati kao predloge za proveru, a ne kao potvrđene ranjivosti. Predloženi limiti, timeout-i i prioriteti zahtevaju potvrdu vlasnika projekta. Ovaj dokument ne menja automatski postojeći kod ili projektnu specifikaciju.

## 11. Referentna dokumentacija

- [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [OWASP Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- [Cloudflare Turnstile — Server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/)
- [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/)
- [Brevo pricing](https://www.brevo.com/pricing/)

Ovo su referentni linkovi za implementaciju. Aktuelne komercijalne uslove i detalje konfiguracije proveriti pre produkcijskog podešavanja.
