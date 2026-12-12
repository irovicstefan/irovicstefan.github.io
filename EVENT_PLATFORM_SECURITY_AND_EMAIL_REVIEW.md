# Event Platform — Security, Authentication & Email Provider Review

**Datum:** 12.12.2026.  
**Status:** Predlog dopune tehničke specifikacije i production readiness checklist  
**Osnovni dokument:** `EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md`, posebno 16.6, 16.8, 16.9, 18 i 19  
**Obuhvat:** MVP, pilot i prvi komercijalni događaji

## 1. Sažetak

Postojeća arhitektura je dobro postavljena za MVP. Zadržati .NET 10, Angular, PostgreSQL, modularni monolit, Docker Compose, Hetzner i sopstvenu passwordless autentifikaciju za obične korisnike. Nema potrebe da se Auth0 ponovo uvodi samo radi njihove prijave.

Pre produkcije treba pojačati nekoliko kontrola: autentifikaciju administratora, zaštitu od iscrpljivanja email kvote, trajanje i opoziv sesija, magic link tok, javnu pretragu gostiju, PIN za osoblje i mrežnu zaštitu servera.

Ovaj dokument objedinjuje prethodnu analizu. Mere opisane kao postojeće zasnivaju se na dostavljenoj specifikaciji, ne na nezavisnom pregledu implementacije. Sve nove vrednosti, arhitektonske izmene i prioriteti su predlozi dok se ne potvrde i implementiraju. Nema garancije da je sistem bezbedan samo zato što je kontrola dokumentovana.

## 2. Email provajderi

### 2.1. Postojeća odluka

U poglavljima 16.6.4, 16.8 i 16.9 predviđeni su:

- Resend ili Brevo za produkcijske transakcione mejlove.
- Mailpit u Docker Compose-u za lokalni development.
- SMTP integracija, koja je prema specifikaciji implementirana 8.12.2026.
- SPF, DKIM i DMARC za produkcijski domen.
- Tekstualna i HTML verzija poruke, lokalizacija i kod u naslovu autentifikacionog mejla.
- Isti servis za prijavu, pozive članovima i kasnija transakciona obaveštenja.

Konačan produkcijski provajder još nije potvrđen. Email je kritična zavisnost: bez isporuke koda ili magic linka novi korisnici i korisnici bez aktivne sesije ne mogu da se prijave.

### 2.2. Poređenje

| Provider | Besplatan paket | Plaćeni paket / cena | Napomena |
|---|---|---|---|
| [Resend](https://resend.com/pricing) | 3.000 mesečno, najviše 100 dnevno | $20 mesečno za 50.000 mejlova | Jednostavna integracija, SMTP i REST API; nema dnevnog limita na Pro planu |
| [Brevo](https://www.brevo.com/products/transactional-email/) | 300 dnevno | Starter od $9 mesečno, konačna cena zavisi od obima i paketa | SMTP i REST API, veći besplatni dnevni limit, EU hosting podataka prema provajderu |
| [Postmark](https://postmarkapp.com/pricing/) | 100 mesečno | Basic $15 mesečno za 10.000 mejlova | Servis specijalizovan za transakcione mejlove, alternativa kada je prioritet isporuka |
| [Amazon SES](https://aws.amazon.com/ses/pricing/) | Proveriti aktuelne promotivne/free-tier uslove; nema trajnog besplatnog paketa na koji se ovde oslanjamo | Essentials $0,16 za 1.000 mejlova u početnom tarifnom razredu | Vrlo povoljan pri većem obimu; dodatna AWS konfiguracija, kvote i operativno održavanje |

Cene i limiti provereni su 12.12.2026. prema javnim stranicama provajdera; mogu se promeniti i ne uključuju nužno poreze, dodatne funkcije ili sve naknade. Proveriti stvarnu ponudu pri otvaranju naloga. Ne postoji nezavisno merenje isporučivosti za naš domen.

Resend je prvobitno bio prvi predlog zbog developer experience-a i jednostavnosti. Posle razmatranja dnevne kvote i mesta obrade podataka, konačan predlog ove analize je **Brevo** za produkciju i **Resend** kao rezervna alternativa.

### 2.3. Data residency i privatnost

Resend navodi da podatke korisnika, sadržaj poruka, delivery logove i webhook podatke skladišti u SAD čak i kada se odabere evropski sending region. Sending region nije isto što i data residency.

Brevo navodi EU hosting podataka; stranica transakcionog servisa konkretno navodi Francusku i Nemačku. Pre ugovaranja proveriti DPA, subprocessore, rokove čuvanja poruka i sve moguće međunarodne prenose. EU hosting sam po sebi nije dokaz potpune usklađenosti sa GDPR-om ili propisima Srbije.

Iz tih razloga i zbog većeg besplatnog dnevnog limita, Brevo ima prednost za inicijalnu produkciju. Amazon SES razmotriti kada poraste obim slanja ili postoji druga potreba za AWS-om. Ne birati servis isključivo prema ceni.

### 2.4. Predložena implementacija

- Zadržati jedan interfejs `IEmailSender` i ne vezivati poslovnu logiku za konkretnog provajdera.
- Development: Mailpit; production: Brevo; alternativna integracija: Resend.
- Zadržati postojeći SMTP pristup dok zadovoljava potrebe. REST API koristiti ako su potrebni napredniji delivery statusi, idempotency ili kontrola isporuke.
- Na Hetzneru koristiti SMTP port 587 uz obavezan STARTTLS i validaciju TLS sertifikata. Hetzner podrazumevano blokira portove 25 i 465, ali ne i 587.
- SPF, DKIM i DMARC sa ispravnim alignment-om; DMARC politiku uvesti kontrolisano, uz proveru svih legitimnih pošiljalaca.
- Isključiti open tracking i click tracking za autentifikacione poruke, posebno magic linkove.
- Pratiti greške pri slanju, bounce/complaint događaje, dnevnu i mesečnu potrošnju kvote; proveravati autentičnost delivery webhookova ako se koriste.
- Odvojiti transakcione mejlove od budućih marketinških poruka.
- Tajne i SMTP/API kredencijale čuvati van repozitorijuma, ograničiti pristup i omogućiti rotaciju.
- Testirati slanje na Gmail, Outlook/Hotmail i druge relevantne domene pre pilot događaja.

### 2.5. Dostupnost email servisa i iscrpljivanje kvote

Besplatni paket je dovoljan kandidat za pilot, ali nije garancija dostupnosti. Brevo navodi da se nakon dostizanja dnevnog limita dodatne transakcione poruke mogu zadržati u retry redu. Takva poruka ne pomaže korisniku ako OTP istekne pre isporuke.

Potrebni su globalni limiti aplikacije, rezervisana kvota za prijavu, odvojene kvote za pozive i obaveštenja, upozorenja pre iscrpljivanja kvote i kontrolisan postupak prelaska na plaćeni paket ili drugi servis. Ne slati istekle OTP poruke; retry mora biti ograničen rokom važenja i ne sme praviti duplikate. Rezervni provider ne mora imati automatski failover u MVP-u, ali prelazak mora biti praktično moguć. Ne preusmeravati slanje naslepo nakon nejasnog ishoda prvog slanja.

## 3. Pregled zaštite od napada

| Vrsta napada | Stanje prema dokumentaciji | Procena / sledeći korak |
|---|---|---|
| Password brute force | Nema lozinki | Klasičan napad lozinkama na aplikaciju uklonjen |
| Credential stuffing | Nema lozinki | Klasičan oblik uklonjen; email nalog i dalje može biti kompromitovan |
| OTP brute force | 6 cifara, 5 pokušaja po kodu, limiti po adresi | Dobro projektovano; proveriti atomske brojače i dodatne limite |
| OTP replay | Jednokratna upotreba, opoziv koda i linka zajedno | Dobro projektovano; proveriti paralelne zahteve |
| Email bombing | Ograničenja po adresi i IP-u, Turnstile | Delimično; dodati globalne limite i zaštitu kvote |
| Account enumeration | Neutralan odgovor nezavisno od postojanja naloga | Predviđeno; proveriti i status, vreme odgovora i retry ponašanje |
| CSRF | Antiforgery i SameSite=Lax | Predviđeno; proveriti sve state-changing endpointove |
| XSS | CSP, output encoding i sanitizacija | Predviđeno; proveriti korisnički sadržaj i Angular bypass mehanizme |
| SQL injection | EF Core i validacija | Proveriti raw SQL i parametrizaciju svih upita |
| IDOR / BOLA | Resource-based authorization i izolacija događaja | Dobro projektovano; obavezni negativni integration testovi |
| Session hijacking | HttpOnly, Secure, SameSite i opozive sesije u bazi | Potrebni absolute timeout i dodatna zaštita sesije |
| DDoS | Firewall, HTTPS, Turnstile na login zahtevu | Nedovoljno; dodati Cloudflare WAF i Tunnel |
| Phishing / krađa email naloga | Prijava dokazom pristupa emailu | Nedovoljno za privilegovane naloge; obavezan passkey za admine |
| Supply chain attacks | CI, review, zakrpe zavisnosti | Delimično; dependency i image scanning |
| Guest enumeration | Minimalni public lookup i planirani rate limiting | Planirano, nije potvrđeno u kodu |
| Staff PIN brute force | Link + PIN, planirani limiti | Planirano, nije potvrđeno u kodu |

Postojeća specifikacija je posebno dobra u pogledu minimalnog javnog prikaza podataka, članstava i autorizacije po resursu, opozivih tokena, zaštite privatnih napomena, evidencije prijava i server-side sesija. Tabela ne predstavlja rezultat penetration testa niti potvrdu pravilne implementacije.

## 4. Brute force i passwordless autentifikacija

### 4.1. Postojeći tok

Prema poglavlju 16.8:

1. Korisnik unosi email uz Cloudflare Turnstile. Odgovor je neutralan, bez informacije o tome da li nalog postoji.
2. Dobija šestocifreni OTP i magic link sa slučajnim tokenom od 256 bita.
3. Korisnik unosi kod ili otvara link; uspešna provera kreira sesiju. Nalog nastaje tek pri prvoj uspešnoj prijavi.
4. Novi kod poništava prethodni. Iskorišćen kod ili link poništava oba načina prijave za isti challenge.
5. Ograničenja koriste ASP.NET Core rate limiting i brojače u PostgreSQL-u.
6. AuthEvent evidencija beleži vreme, ishod, nalog ili adresu i IP, bez kodova i tokena, sa rokom čuvanja od 90 dana.

Odsustvo lozinki uklanja klasičan password brute force i credential stuffing na našoj aplikaciji, ali ne uklanja krađu email naloga, phishing, krađu sesije ili druge oblike account takeover-a.

### 4.2. Parametri i preporuke

| Parametar | Trenutno | Predlog |
|---|---|---|
| Dužina OTP-a | 6 cifara | Zadržati |
| Važenje OTP-a | 10 min | Zadržati |
| Pogrešni pokušaji po kodu | 5 | Zadržati |
| Pogrešni pokušaji po emailu | 10 u 24 h | Zadržati, uz zaštitu od namernog zaključavanja |
| Zaključavanje adrese | 1 h | Progresivno ograničavanje, pažljivo testirati abuse i recovery |
| Resend cooldown | 60 s | Zadržati |
| Slanje po adresi | 3 u 15 min | Zadržati |
| Dnevno slanje po adresi | 10 | Zadržati |
| Zahtevi po IP adresi | Npr. 20 na sat | Zadržati kao početnu vrednost; prilagoditi stvarnom prometu |
| Magic link token | 256 bita | Zadržati |
| Globalni email limit | Nije definisan | Dodati |

Šestocifreni OTP je praktičan za obične korisnike ovog MVP-a pod uslovom da se sva ograničenja dosledno primenjuju. Nema potrebe uvoditi osam cifara samo radi prividno veće sigurnosti. Email OTP nije phishing-resistant autentifikacija niti sam po sebi drugi faktor.

### 4.3. Obavezne provere implementacije

- Generisati kodove i tokene pomoću `RandomNumberGenerator`, bez običnog `Random`.
- Čuvati OTP kao HMAC-SHA256 sa zasebnim serverskim tajnim ključem i vezom sa konkretnim challenge-om; nikada plaintext kod ili običan nezaštićen hash kratkog OTP-a.
- Čuvati samo hash visokentropijskog magic link tokena; ne čuvati originalni token u trajnim logovima.
- Atomski ažurirati broj pokušaja i iskorišćenje koda/tokena u PostgreSQL-u. Paralelni zahtevi ne smeju zaobići limit ili izdati više sesija iz istog challenge-a.
- Primeniti limite i na verifikaciju koda, ne samo na zahtev za slanje. Kombinovati challenge, adresu, IP i globalne zaštite; promena IP-a ili novi challenge ne smeju resetovati ograničenje po adresi.
- Cloudflare Turnstile obavezno validirati server-side, uključujući očekivani hostname i action gde se koriste. U produkciji se provera ne sme moći isključiti klijentskim parametrom.
- Sprečiti da napadač trajno blokira tuđi nalog slanjem pogrešnih kodova ili ponovnim zahtevima; koristiti progresivno usporavanje, kontrolisani cooldown i bezbedan recovery.
- Globalni rate limit i ograničen budžet slanja da se ne iscrpi kvota email provajdera.
- Proveriti da odgovori, status kodovi, retry ponašanje i vreme odgovora ne otkrivaju da li nalog postoji.
- Evidentirati security događaje bez OTP-a, magic link tokena, session tokena i nepotrebnog PII-ja.

## 5. Najvažnije bezbednosne izmene

### 5.1. P0 — MFA / passkey za Platform Admin

Najveći nedostatak trenutnog plana je isti email-only login za sve naloge, uključujući administratorske. Ako neko preuzme administratorski email nalog, može preuzeti platformsku administraciju.

| Korisnik | Predložena autentifikacija |
|---|---|
| Event Owner / Editor / Viewer | Email OTP ili Magic Link |
| Venue Owner / Coordinator | Email OTP ili Magic Link |
| Platform Admin | Obavezan Passkey / WebAuthn sa user verification i kontrolisanim recovery-jem |
| Staff | Link + PIN, ograničena sesija |
| Guest | Javni ili personalizovani link |

Ne odlagati jaču autentifikaciju administratora do uvođenja većeg broja admina ili pristupa gostima. Pristup emailu ne sme biti dovoljan za aktiviranje privilegovane administratorske sesije. WebAuthn može biti obavezni dodatni korak posle email prijave ili primarni phishing-resistant način prijave za admina. Zahtevati user verification i proveravati challenge, origin i RP ID na serveru. Enrollment, zamena i recovery passkey-a moraju biti zaštićeni od preuzimanja samo preko emaila; obezbediti rezervni passkey ili kontrolisan offline recovery postupak.

Dodela i uklanjanje admin uloge, promene pristupa i druge kritične akcije treba da zahtevaju svežu autentifikaciju i audit. Prvog admina bezbedno bootstrap-ovati iz konfiguracije, bez trajnog mehanizma za automatsku dodelu privilegija nakon inicijalnog podešavanja.

NIST SP 800-63B-4 ne prihvata email kao out-of-band autentifikator. U ovom potrošačkom MVP-u email-only prijava za obične korisnike predstavlja svesno prihvatanje rizika, ne tvrdnju o usklađenosti sa NIST AAL2 ili svim ASVS Level 2 kontrolama. Privilegovani nalozi zahtevaju jaču zaštitu. Kasnije se mogu ponuditi passkeys i vlasnicima objekata/događaja.

### 5.2. P0 — Session security

Trenutno: sesija važi 30 dana od poslednje aktivnosti i produžava se korišćenjem; nema jasno definisanog apsolutnog roka. Sesije se čuvaju u bazi i mogu se opozvati. Kolačić je HttpOnly, Secure u produkciji i SameSite=Lax, uz CSRF zaštitu.

Predložena početna politika:

| Parametar | Običan korisnik | Platform Admin |
|---|---|---|
| Idle timeout | 7 dana | 30 min |
| Absolute timeout | 30 dana | 12 h |
| HttpOnly | Da | Da |
| Secure | Da | Da |
| SameSite | Lax | Lax |
| Reauthentication za kritične akcije | Da | Da |

Ovo su proizvodni predlozi, ne univerzalne OWASP/NIST vrednosti. Duži idle timeout običnih korisnika je kompromis radi jednostavnosti korišćenja; pre produkcije dokumentovati opravdanje i razmotriti kraće trajanje za Venue Owner ili druge osetljive uloge. OWASP preporučuje server-side idle i absolute timeout.

Dodatne mere:

- Koristiti `__Host-EventPlatform.Session` cookie u produkciji (`Secure`, `Path=/`, bez `Domain` atributa, `HttpOnly`, `SameSite=Lax`).
- Rotirati sesiju nakon prijave i promene privilegija radi sprečavanja session fixation-a. Stara sesija mora prestati da važi.
- Server proverava isteka, opoziv, aktivnost korisnika i aktuelne privilegije pri svakom autorizovanom zahtevu.
- Odjava poništava sesiju na serveru; deaktivacija naloga opoziva sve njegove sesije. Zadržati odjavu sa svih drugih uređaja.
- Za kritične akcije zahtevati svežu autentifikaciju; za admina obaveznu privilegovanu WebAuthn proveru prema politici.
- Bez tokena u `localStorage`, logovima ili analytics-u. Ako se koristi referenca na sesiju, zaštititi i njen serverski zapis.
- ASP.NET Core Data Protection ključevi moraju biti trajno sačuvani van životnog ciklusa kontejnera i zaštićeni od neovlašćenog pristupa.
- CSRF zaštita važi za sve relevantne state-changing zahteve, uključujući autentifikaciju i promene privilegija.

### 5.3. P0 — Cloudflare WAF i Tunnel ispred Hetznera

Turnstile štiti određeni tok od botova, ali nije zamena za mrežnu zaštitu kompletnog servera.

Predložena arhitektura:

```mermaid
flowchart TD
    U[Internet / Users] --> CF[Cloudflare: DNS, WAF, DDoS, rate limiting]
    CF --> T[Cloudflare Tunnel]
    subgraph H[Hetzner VPS / Docker Compose]
        T --> CD[cloudflared]
        CD --> C[Caddy reverse proxy]
        C --> A[ASP.NET Core + Angular]
        A --> DB[(PostgreSQL - private network)]
        A --> S[Authentication, authorization, rate limiting, CSRF, validation, audit]
    end
    A --> E[Brevo transactional email]
    A --> R[Cloudflare R2 private storage]
```

Tekstualni prikaz:

```text
Internet / Users
       |
Cloudflare DNS + WAF + DDoS + Rate Limiting
       |
Cloudflare Tunnel (cloudflared, outbound connection)
       |
Hetzner VPS / Docker Compose
  Caddy (internal reverse proxy)
       |
  ASP.NET Core API + Angular
  Authentication | Authorization | Rate Limiting
  CSRF | Input Validation | Audit Logging
       |
  PostgreSQL (private Docker network)

External services: Brevo, Cloudflare R2
```

Cloudflare Free uključuje osnovni Free Managed Ruleset i jedno rate limiting pravilo. To nije puna zamena za aplikativno ograničavanje niti garancija zaštite od svih DDoS scenarija. Tunnel omogućava da `cloudflared` uspostavi izlaznu vezu i da javni portovi 80/443 na origin serveru budu zatvoreni, čime se sprečava direktno zaobilaženje Cloudflare zaštite. Zadržati Caddy kao interni reverse proxy; javni TLS se terminira na Cloudflare-u, a komunikacija unutar origin-a mora biti pravilno podešena i ograničena.

Potrebno:

- `cloudflared` kao dodatni servis; Caddy, app i db na internim Docker mrežama bez javnog mapiranja portova.
- Zatvoriti javne 80/443 i 5432 na Hetzner firewall-u i host firewall-u nakon verifikacije Tunnel-a. Obratiti pažnju na Docker port publishing i IPv6.
- SSH samo ključem, bez root/password logina; po mogućnosti IP allowlist ili privatni VPN, sa dokumentovanim emergency pristupom.
- U .NET-u pravilno podesiti `ForwardedHeaders`, `KnownProxies` / `KnownNetworks` i pouzdani lanac Caddy/Cloudflare proxy-ja. Ne verovati proizvoljnim `X-Forwarded-For` ili `CF-Connecting-IP` headerima sa interneta.
- WAF pravila prilagoditi javnim endpointovima; ASP.NET Core i PostgreSQL zadržavaju preciznije limite po challenge-u, korisniku, email adresi i događaju.
- Ne cache-irati privatne, autentifikacione ili guest lookup odgovore na Cloudflare-u; `Cache-Control: no-store` gde se obrađuju poverljivi podaci.
- Testirati direktan pristup origin IP-u, IPv4 i IPv6, kao i ponašanje tokom prekida Tunnel-a.
- Koristiti monitoring dostupnosti, alerting i rezervni offline izvoz za dan događaja.

### 5.4. P0 — Magic link security

Email security skeneri mogu automatski otvoriti link iz poruke. Ne sme se potrošiti jednokratni token niti otvoriti sesija samo zbog GET zahteva.

- `GET /login/verify` samo prikazuje stranicu za potvrdu prijave, bez kreiranja sesije i bez trošenja tokena.
- Eksplicitna korisnička akcija pokreće `POST`, koji validira i atomski iskorišćava token i kreira sesiju. Ne izvršavati automatski POST samo pri učitavanju stranice.
- `Referrer-Policy: no-referrer` i `Cache-Control: no-store` na stranicama sa tokenima.
- Bez tokena u application/proxy logovima, analytics-u, error trackingu ili email click tracking-u.
- Validirati `returnUrl`; prihvatati samo dozvoljene lokalne putanje, bez open redirect-a.
- Magic link generisati iz pouzdane konfiguracije javnog domena, ne iz proizvoljnog `Host` headera.
- Zadržati postojeće trajanje, jednokratnost, hash i zajedničko poništavanje OTP-a i linka.
- Razmotriti bezbednost login CSRF-a i vezu tokena sa login challenge-om; sačuvati mogućnost prijave na uređaju na kojem je email otvoren.

Isto pravilo bez state-changing GET zahteva primeniti na prihvatanje poziva, RSVP i druge osetljive linkove. Promena u odnosu na doslovnu prijavu jednim klikom je dodatna eksplicitna potvrda radi otpornosti na automatsko otvaranje linkova.

### 5.5. P0 — Javna pretraga gostiju

Javni QR je po prirodi deljiv; slučajan token događaja otežava pronalaženje nepoznatog događaja, ali nije dokaz da je osoba koja ga koristi pozvani gost.

- Javni token događaja generisati kriptografski bezbedno, uz dovoljnu entropiju, bez internog ID-a; omogućiti opoziv i rotaciju.
- Tačno normalizovano poklapanje imena, bez autocomplete-a, prefiksne pretrage ili kompletnog spiska gostiju.
- Vraćati samo broj/naziv stola i potreban deo prikaza rasporeda, bez kontakata, obroka, beležaka ili drugih gostiju.
- Kod duplikata imena koristiti lični kod/link ili pomoć osoblja, bez prikaza liste kandidata.
- Rate limiting po događaju, klijentu i globalno, uz dodatne signale i kontrolu neuspelih pokušaja. Turnstile koristiti pri sumnjivoj aktivnosti.
- Opciono uvesti personalizovane linkove ili individualne kodove za privatnije događaje. Tačno poklapanje imena i rate limiting ne sprečavaju potpuno ciljano otkrivanje prisustva osobe.
- Ne oslanjati se na `noindex` kao kontrolu pristupa. Osetljive odgovore ne cache-irati i ne izlagati u URL parametrima ili logovima.
- Uvažiti scenario u kome mnogo legitimnih gostiju istovremeno koristi isti restoran Wi-Fi. Limiti ne smeju proizvesti masovnu blokadu tokom dolaska gostiju; testirati burst sa zajedničke IP adrese.
- Kada pretraga nije dostupna, uputiti gosta na doček i rezervni offline spisak.

### 5.6. P0 — Staff PIN, invitation i resource authorization

Specifikacija 16.7 i 18.2 već predviđa link + PIN za doček i kuhinju, zaseban token po događaju i ulozi, odvojeno saopštavanje PIN-a, opoziv i istek dan nakon događaja. Ove kontrole treba implementirati i proveriti pre nego što se funkcija koristi u produkciji.

- Staff link i PIN moraju biti nasumični; PIN ne čuvati kao plaintext. Ograničiti neuspele pokušaje po tokenu, IP-u i globalno, uz zaštitu od namerne blokade dočeka.
- Kratkotrajna staff sesija sme da pristupa samo jednom aktiviranom događaju i ulozi. Opoziv linka ili gubitak aktivacije mora onemogućiti i postojeće staff sesije.
- Doček vidi imena i stolove; kuhinja obroke po stolovima i zbir bez imena i kontakata.
- Poziv članovima mora biti jednokratan, vremenski ograničen, vezan za pozvanu email adresu i opoziv. Ponovno slanje poništava prethodni token. Postojeća pravila: token 256 bita, 14 dana, 20 slanja dnevno po nalogu i 100 zahteva na sat po IP-u za otvaranje/prihvatanje.
- Privatni endpointi proveravaju aktivno članstvo, ulogu, konkretan resurs i entitlement gde je potreban. UI route guard nije autorizacija.
- Integration testovi moraju potvrditi izolaciju između različitih korisnika, događaja i objekata, uključujući pokušaje pristupa tuđim gostima, stolovima, izvozima i administrativnim akcijama.

## 6. Production Security Readiness Checklist

**P0** = neophodno pre prvog stvarnog produkcijskog događaja za relevantne aktivne funkcije. **P1** = sledeći prioritet; poželjno pre šireg komercijalnog lansiranja. Checklist nije označen kao završen jer implementacija nije nezavisno proverena.

### P0 — Production blockers

- [ ] Brevo, SPF, DKIM, DMARC i monitoring email kvote; proveriti isporuku i plan za iscrpljivanje kvote.
- [ ] Passkey/MFA za Platform Admin, zaštićen enrollment i recovery.
- [ ] Cloudflare WAF i Tunnel; zatvoriti direktan javni pristup origin-u.
- [ ] OTP concurrency, replay protection, server-side Turnstile i global rate limiting.
- [ ] Absolute session timeout, idle timeout, rotacija i session revocation.
- [ ] Magic link security: GET bez potrošnje tokena, eksplicitni POST, bez curenja tokena i open redirect-a.
- [ ] Guest lookup i Staff PIN zaštita, uključujući shared Wi-Fi i opoziv.
- [ ] Cross-tenant authorization integration testovi i provera svih privatnih endpointova.
- [ ] Audit log za administrativne i security akcije; bez tajni i nepotrebnih ličnih podataka.
- [ ] PostgreSQL runtime korisnik bez superuser/DDL privilegija; odvojeni korisnik za migracije i administraciju.
- [ ] Docker non-root gde je primenljivo, secrets van repozitorijuma i persistent Data Protection keys.
- [ ] Backup i restore test; šifrovani backup-i, kontrola pristupa i dokumentovan recovery postupak.

### P1 — Dodatno unapređenje i kontinuirana kontrola

- [ ] GitHub Dependabot i dependency scanning za .NET i npm zavisnosti.
- [ ] Trivy ili ekvivalent — Docker image scanning; kritične ranjivosti rešiti pre produkcije.
- [ ] OWASP ZAP — DAST security testing na odvojenom, ovlašćenom testnom okruženju.
- [ ] Security alerting i incident response: pokušaji zloupotrebe, rast grešaka, neobično slanje mejlova, opoziv sesija i tajni, kontakt i postupanje tokom incidenta.

Osnovni monitoring, upozorenja na neuspeh prijave/isporuke i mogućnost reagovanja na incident ne treba odlagati ako su neophodni za P0 kontrole.

## 7. Security QA i kriterijumi prihvatanja

Predviđeni stack za testiranje je xUnit za unit/integration i Playwright za E2E. Pre produkcije uraditi zaseban code review prema OWASP ASVS Level 2 kao cilju, sa evidencijom primenljivih kontrola, testova i prihvaćenih odstupanja.

| Test | Očekivani rezultat |
|---|---|
| OTP istekne ili je već iskorišćen | Ne može izdati novu sesiju |
| Paralelna verifikacija istog OTP-a ili magic linka | Najviše jedno uspešno iskorišćenje |
| Više pogrešnih OTP pokušaja, novi challenge ili druga IP adresa | Limiti po challenge-u i adresi ostaju primenljivi |
| Zahtev sa nevalidnim ili ponovljenim Turnstile tokenom | Server odbija zahtev |
| Postojeća i nepostojeća email adresa | Neutralno, uporedivo ponašanje bez otkrivanja naloga |
| Email flooding / globalna kvota | Sistem ograničava slanje i upozorava pre iscrpljivanja provajdera |
| Automatsko otvaranje magic link GET-a | Ne potroši token i ne kreira sesiju |
| Opoziv, logout, deaktivacija ili promena uloge | Stara sesija ne zadržava pristup |
| Absolute timeout uz stalnu aktivnost | Sesija ipak ističe |
| Admin sa pristupom emailu, bez passkey-a | Ne dobija administratorska prava |
| Korisnik traži tuđi događaj, gosta, salu ili export | API odbija pristup |
| Staff PIN i token van dozvoljenog scope-a ili nakon opoziva | API odbija pristup |
| Guest lookup sa zajedničke IP adrese | Legitimni korisnici mogu raditi; zloupotreba je ograničena |
| XSS, CSRF, SQL injection, formula injection | Input/output zaštite i parametrizacija sprečavaju nedozvoljeno ponašanje |
| Direktan origin IP, javni port baze ili lažni proxy header | Nema zaobilaženja mrežnih i aplikativnih kontrola |
| Vraćanje backup-a na čistom serveru | Podaci i potrebni ključevi obnovljeni u dokumentovanom postupku |

Testirati i negativne scenarije, konkurentne zahteve, promene privilegija, retry, prekid mreže i email provajdera. Koristiti sintetičke podatke, nikada stvarne spiskove gostiju za security testove ili AI promptove. Ove provere nisu izvršene u okviru ove analize.

## 8. Konačan predlog arhitekture

| Komponenta | Izbor |
|---|---|
| Backend | .NET 10 / ASP.NET Core |
| Frontend | Angular |
| Database | PostgreSQL |
| Authentication | Custom passwordless: Email OTP / Magic Link za obične korisnike |
| Admin authentication | Obavezan Passkey / WebAuthn |
| Authorization | Resource-based policies i aktivna članstva |
| Email production | Brevo |
| Email development | Mailpit |
| Email alternative | Resend; Amazon SES razmotriti kasnije |
| Hosting | Hetzner VPS |
| Deployment | Docker Compose, jedan application image |
| Reverse proxy | Caddy |
| Network security | Cloudflare WAF + Tunnel |
| Bot protection | Cloudflare Turnstile |
| Object storage | Cloudflare R2, private bucket |
| Rate limiting | ASP.NET Core + PostgreSQL, Cloudflare kao dodatni sloj |
| Security standard | OWASP ASVS Level 2 kao cilj, uz dokumentovane razlike |
| Testing | xUnit, Playwright, dependency/image scanning, OWASP ZAP |

Ne uvoditi Redis, Kubernetes, microservices ili skupe enterprise security servise bez realne potrebe. PostgreSQL je dovoljan za trajne brojače i sesije u ovom obimu, uz korektne transakcije i merenje. Cloudflare i aplikativni rate limiting se dopunjuju; nijedan pojedinačni sloj ne zamenjuje autorizaciju.

## 9. Izvori

### Projektna dokumentacija

- `EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md`: 8.9 (Guest Portal), 16.5 (API), 16.6 (Hosting), 16.7 (URL i staff tokovi), 16.8 (Authentication), 16.9 (Email Invitations), 17 (Model podataka), 18 (Security), 19 (Testing). Dostavljena verzija sadrži izmene do 12.12.2026.
- Posebno: 16.8 opisuje implementaciju prijave od 8.12.2026, 16.9 implementaciju email poziva, dok 18.2 navodi planirano ograničavanje guest lookup i PIN tokova kada budu povezani sa API-jem.

### Zvanična dokumentacija provajdera i standarda

- [Resend — Pricing](https://resend.com/pricing)
- [Resend — GDPR i data residency](https://resend.com/security/gdpr)
- [Brevo — Transactional Email](https://www.brevo.com/products/transactional-email/)
- [Brevo — Free plan limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)
- [Brevo — Pricing plans](https://help.brevo.com/hc/en-us/articles/208589409-About-Brevo-s-pricing-plans)
- [Postmark — Pricing](https://postmarkapp.com/pricing/)
- [Amazon SES — Pricing](https://aws.amazon.com/ses/pricing/)
- [Hetzner — Cloud Server FAQ (SMTP ports)](https://docs.hetzner.com/cloud/servers/faq/)
- [Cloudflare — WAF](https://developers.cloudflare.com/waf/)
- [Cloudflare — Rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/)
- [Cloudflare — Tunnel](https://developers.cloudflare.com/tunnel/)
- [Cloudflare — Tunnel with firewall](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/tunnel-with-firewall/)
- [Cloudflare — Turnstile server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- [NIST SP 800-63B-4 — Authentication and Authenticator Management](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP — Application Security Verification Standard (ASVS)](https://owasp.org/www-project-application-security-verification-standard/)
- [Microsoft — ASP.NET Core rate limiting](https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit)
- [Microsoft — Forwarded headers and reverse proxies](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/proxy-load-balancer)
- [Microsoft — ASP.NET Core Data Protection](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/introduction)

## 10. Zaključak i ograničenja

Od klasičnog brute force napada sistem je na nivou specifikacije dobro zaštićen. Najveći prostor za unapređenje su administratori sa email-only autentifikacijom, iscrpljivanje email kvote, sesije bez apsolutnog roka, automatsko otvaranje magic linkova, zaštita javnih i staff endpointova i direktno izložen origin server.

Predlog je Brevo za produkciju, Mailpit za development, Resend kao alternativa, uz postojeću .NET/Angular/PostgreSQL arhitekturu. Za admina uvesti WebAuthn, Cloudflare WAF/Tunnel staviti ispred Hetznera i dodati preciznu aplikativnu zaštitu. Odluke o timeout-ima, PIN-u, globalnim kvotama, privacy režimu gostujuće stranice i recovery postupcima potvrditi prema riziku i potrebama pilot događaja.

Ovo je pregled specifikacije, ne audit izvornog koda, deployment konfiguracije ili penetration test. Nisu potvrđeni stvarni efekti zaštite, isporučivost emaila, usklađenost sa standardima niti izvršenje checklist stavki. P0 stavke treba implementirati i verifikovati pre obrade stvarnih podataka; zatim sprovesti security code review i dokumentovati preostale rizike. Izvorni poslovni plan nije izmenjen ovim dokumentom.
