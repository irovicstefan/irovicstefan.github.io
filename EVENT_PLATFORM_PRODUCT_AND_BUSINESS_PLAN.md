# Event Platform — poslovni plan, funkcionalna specifikacija i razvojni plan

**Verzija:** 1.0  
**Datum:** 28. novembar 2026.  
**Status:** Usaglašeni pravac proizvoda + radni predlozi za implementaciju  
**Tržište za početak:** Srbija; arhitektura pripremljena za međunarodnu upotrebu  
**Format:** Markdown, pogodan za Git repozitorijum i dalju razradu uz AI development alate

> Radni naziv `Event Platform` nije predlog konačnog brenda. Ovaj dokument objedinjuje postojeći prototip, prethodno istraživanje tržišta, poslovni model, sve prethodno razmatrane funkcionalnosti, generičku podršku za događaje i višejezičnost. Ne predstavlja gotovu tehničku specifikaciju svakog API endpointa, konačni cenovnik ili pravno mišljenje.

## Sadržaj

1. [Sažetak i dogovorene odluke](#1-sažetak-i-dogovorene-odluke)
2. [Vizija i princip poslovanja](#2-vizija-i-princip-poslovanja)
3. [Postojeći prototip i polazište](#3-postojeći-prototip-i-polazište)
4. [Istraživanje tržišta](#4-istraživanje-tržišta)
5. [Korisnici, uloge i pristup](#5-korisnici-uloge-i-pristup)
6. [Generički model događaja](#6-generički-model-događaja)
7. [Korisnički tokovi](#7-korisnički-tokovi)
8. [Faza 1 — MVP](#8-faza-1--mvp)
9. [Višejezičnost od prve verzije](#9-višejezičnost-od-prve-verzije)
10. [Faza 2 — pozivnice, RSVP i organizacija](#10-faza-2--pozivnice-rsvp-i-organizacija)
11. [Faza 3 — dodatna vrednost](#11-faza-3--dodatna-vrednost)
12. [Faza 4 — partneri i preporuke](#12-faza-4--partneri-i-preporuke)
13. [Faza 5 — širenje platforme](#13-faza-5--širenje-platforme)
14. [UX i dizajn](#14-ux-i-dizajn)
15. [Poslovni model, cene i finansije](#15-poslovni-model-cene-i-finansije)
16. [Tehnička arhitektura](#16-tehnička-arhitektura)
17. [Model podataka i poslovna pravila](#17-model-podataka-i-poslovna-pravila)
18. [Bezbednost, privatnost i pouzdanost](#18-bezbednost-privatnost-i-pouzdanost)
19. [Implementacija, testiranje i kriterijumi prihvatanja](#19-implementacija-testiranje-i-kriterijumi-prihvatanja)
20. [Pilot, širenje i merenje uspeha](#20-pilot-širenje-i-merenje-uspeha)
21. [Master backlog](#21-master-backlog)
22. [Rizici i otvorene odluke](#22-rizici-i-otvorene-odluke)
23. [Izvori i ograničenja](#23-izvori-i-ograničenja)

---

## 1. Sažetak i dogovorene odluke

Razvijamo jednostavnu web platformu koja organizatoru bilo koje proslave omogućava da unese goste, rasporedi ih po stolovima, evidentira posebne obroke, definiše protokol i objavi informacije za goste. Restoran dobija pristup organizacionim podacima potrebnim za pripremu događaja, a gost na telefonu brzo pronalazi svoj sto i ostale informacije.

Prvi dokaz korisnosti je lično iskustvo: prototip napravljen za sopstveno venčanje bio je koristan restoranu. To je dobar početak za pilot, ali nije dokaz ukupne tržišne tražnje ili spremnosti organizatora da plate. Konkurencija u Srbiji i inostranstvu postoji i već nudi slične funkcije; zato ćemo se razlikovati praktičnim tokom rada, pristupačnom cenom, jednostavnošću i odnosom sa partnerima.

**Poslovni model:** restoran je partner, ne kupac obavezne licence. Prvi restoran dobija platformu besplatno i preporučuje je svojim klijentima. Organizator plaća jednokratno po događaju; gost koristi javni prikaz besplatno, bez naloga i instalacije. Predlog za testiranje je 2.990 RSD po događaju, a ne zaključana cena. Nacrt i probni pregled treba da budu dostupni pre uplate. Širenje se zasniva na preporukama restorana i samih organizatora.

**Najvažnija dopuna:** od prve verzije proizvod je generički za bilo koji `Event`, a ne isključivo za venčanje. Venčanje, krštenje, rođendan, punoletstvo, poslovni događaj i drugi tipovi samo su opcioni šabloni. Nijedna ključna funkcija ne zavisi od toga da li postoje mladenci, crkva, prvi ples ili drugi običaji. Višejezičnost je deo MVP-a, ne naknadna funkcionalnost.

**Tehnički pravac:** modularni monolit, .NET i Angular, relaciona baza, jedan deployment i više izolovanih partnerskih organizacija. U prvoj verziji vlasnik objekta ili platformski admin kreira događaj za partnerski objekat i poziva organizatora. Samostalno kreiranje događaja od strane organizatora je odloženo.

### 1.1. Šta je potvrđeno, a šta je predlog

| Odluka | Status |
|---|---|
| Jednostavna i efikasna web aplikacija | Dogovoreno |
| Prvi restoran ne plaća korišćenje | Dogovoreno |
| Restorani kao partneri, organizatori kao kupci | Dogovoreni pravac; besplatan osnovni portal i za naredne partnere je predlog politike |
| Jedna platforma, inicijalno jedan restoran, proširiva na druge | Dogovoreno |
| Kreiranje događaja i aktivacija | Vlasnik objekta ili platformski admin kreira nacrt i poziva organizatora. Organizator prihvatanjem postaje vlasnik događaja i plaća aktivaciju. |
| Svi tipovi proslava dostupni od prve verzije | Dogovoreno |
| `Event` kao osnovni domen; tip i naziv opciono prilagodljivi | Dogovoreno |
| Višejezičnost od početka | Dogovoreno |
| Gosti, stolovi, obroci, protokol, informacije i QR | Dogovoreno kao osnovna vrednost |
| Pozivnice, RSVP, album, partneri i ostala proširenja | Dogovoreni pravac, faze predstavljaju prioritete |
| 2.990 RSD, naplata pri objavi, probni događaji, rok čuvanja | Radni predlozi za validaciju |
| srpski (latinica/ćirilica), engleski; nemački kasnije | Predlog početnih jezika, nije konačan izbor |
| .NET 10, Angular, PostgreSQL, Identity, Docker | Predloženi stack, potvrditi pre implementacije |

## 2. Vizija i princip poslovanja

### 2.1. Problem koji rešavamo

Organizacija proslave često podrazumeva komunikaciju preko telefona, Vibera, mejla, Excel tabela i štampanih spiskova. Organizator održava listu gostiju, restoran raspored stolova i broj menija, a gosti na ulazu traže informaciju gde sede. Izmene u poslednjem trenutku lako dovode do različitih verzija spiska.

Platforma treba da bude zajednički izvor ažurnih podataka, bez zamene celokupnog poslovanja restorana. Domaćin dočeka i štampani spisak ostaju korisni, posebno kada gost nema telefon ili internet.

### 2.2. Vrednost za učesnike

| Učesnik | Vrednost |
|---|---|
| Restoran / sala / hotel | Besplatan alat, uredniji doček, tačan raspored, pregled obroka, lakša komunikacija, dodatna vrednost klijentima |
| Koordinator i osoblje | Jedna potvrđena verzija, manje prepisivanja, jasno vidljive izmene, štampani rezervni pregled |
| Organizator / domaćin | Jedno mesto za goste, raspored, ishranu, protokol i informacije; ne mora da zna tehničke detalje |
| Gost | Bez naloga i instalacije; brzo pronalaženje stola, satnice, lokacije i drugih informacija |
| Platforma | Prihod od stvarno aktiviranih događaja, organski rast i ponovljiva konfiguracija |
| Pružaoci dodatnih usluga | Kasnije preporuke i vidljivost, bez obavezne provizije ili plaćene pozicije |

### 2.3. Principi proizvoda

- Poštena i transparentna jednokratna cena; bez skrivenih naknada, automatske obnove ili obaveznih dodataka.
- Restoran ne mora da kupi licencu da bi preporučio osnovnu aplikaciju; prvi partner ne plaća. Predlog je da i ostali restorani imaju isti besplatni osnovni portal.
- Platforma se preporučuje kao opcija, ne uslov za rezervaciju proslave. Organizator ima slobodu da je ne koristi.
- Nema prodaje ličnih podataka gostiju, reklamnih banera na sajtu proslave ili nametljivih marketinških poruka.
- Prvo rešavamo stvarni problem: gosti, raspored i operativni pregled. Broj funkcionalnosti nije cilj sam po sebi.
- Konfiguracija umesto custom razvoja za svaku salu; samostalno korišćenje umesto ručnog unosa za svakog klijenta.
- Mobile-first za goste, pregledan desktop i tablet za organizatora i restoran.
- Univerzalni domen, izbor funkcionalnosti po događaju, bez nametanja tradicije ili tipa proslave.
- Pristupačnost, privatnost, višejezičnost i pouzdanost od početka.
- AI koristiti kao alat za brži development i testiranje; odgovornost za kvalitet, zaštitu podataka i podršku ostaje na nama.

## 3. Postojeći prototip i polazište

**Prototip:** [postojeći statički sajt](https://irovicstefan.github.io/). U prethodnom istraživanju pregledani su HTML i klijentska logika. [Izvorna analiza prototipa](https://chatgpt.com/space/page_f54b92de31208191b5e252d230215300).

| Postojeće rešenje | Generički proizvod |
|---|---|
| Jedna konkretna svadba | Proizvoljan broj nezavisnih događaja |
| Podaci u odvojenim JavaScript datotekama | Baza, API i korisnički panel |
| Pretraga imena i prezimena uz normalizaciju | Ograničena, privatna pretraga unutar jednog događaja |
| Vizuelni raspored konkretne sale | Ponovljivi šabloni, kopija rasporeda za svaki događaj |
| Liste po stolovima | Organizator i restoran imaju autorizovani pregled; gost samo svoj rezultat |
| Posebna ishrana | Strukturisani tipovi menija i radni izveštaj za restoran |
| Protokol/satnica | Generičke aktivnosti koje se mogu prevoditi i prikazivati po izboru |
| Promena teme | Pristupačne teme, naslovne slike, logo, osnovni branding |
| Ručna promena podataka i objava | Nacrt, pregled, potvrda, objavljivanje, istorija i izvoz |

U pregledanom javnom prototipu nije identifikovan multi-event administrativni panel ni RSVP forma. Postojeću logiku pretrage, prikaza sale i protokola treba iskoristiti kao UX referencu, ne nužno direktno kopirati kod. Javno isporučivanje kompletnog spiska gostiju ili posebnih obroka u statičkim JS fajlovima nije prihvatljiv model za produkciju. Ne prenosi se stvarni spisak sa prototipa u demo ili testne podatke; koriste se sintetička imena.

## 4. Istraživanje tržišta

Prethodno istraživanje izvršeno je 28.11.2026. Sledeći pregled zadržava tada zabeležene javne cene, bez novog proverenog cenovnika u ovom dokumentu. Cene su u izvornim valutama, bez izmišljanja poreskog tretmana. Paketi nisu direktno uporedivi: razlikuju se broj gostiju, trajanje hostinga, funkcije, obim podrške i usluga pripreme. Navodi ponuđača ne dokazuju njihovu prodaju ili kvalitet.

### 4.1. Srbija i region

| Rešenje | Funkcionalnosti / pozicioniranje | Javno zabeležena cena |
|---|---|---|
| [Moj organizator](https://mojorganizator.rs/pravna-lica) | Direktni B2B za restorane, sale i hotele: sale, kalendar, klijentski nalozi, raspored, pozivnice, meniji, zaposleni i izvoz | Mesečna/godišnja licenca po dogovoru; mesec probe |
| [Moj Trenutak Business](https://www.mojtrenutak.rs/za-agencije/) | Više proslava, pristup klijenata/saradnika, gosti i stolovi, QR doček, pozivnice, galerija | 3.500 RSD po proslavi; bez pretplate; prve dve tokom sedmodnevne probe besplatne |
| [Plan Sjedenja](https://plansjedenja.com/) | Raspored, QR pronalaženje stola, RSVP, poslovni paket sa logotipom partnera | 19 € osnovni do 80 gostiju; 39 € Pro; poslovni Planer oglašen 99 €/mesec |
| [Seatify](https://www.seatify.rs/) | Raspored, QR, RSVP; viši paketi pozivnica i album | Ograničeni besplatni paket do 75 gostiju; Plan 2.490, Moments 5.990, Signature 7.990 RSD po događaju |
| [Svatovi](https://www.svatovi.rs/cene) | Pozivnice, planer i usluga pripreme za par | 3.900 / 8.900 / 17.900 RSD jednokratno |
| [Weddinvite](https://weddinvite.app/cenovnik) | Digitalne pozivnice i povezani moduli; moguće kupiti samo raspored | 49 / 99 / 179 €; samo raspored 19 € za 60 dana |

Napomene: Plan Sjedenja je prikazivao i godišnji iznos 948 € uz ne sasvim usklađene oznake mesečne i godišnje ponude; ne zaključujemo tačnu godišnju naplatu. Moj organizator navodio je ograničavanje pristupa po isteku licence; naša ideja je da uplaćena proslava ostane dostupna do dogovorenog roka. Seatify već u plaćenom osnovnom paketu ima RSVP, što je važno za pozicioniranje naše početne cene.

### 4.2. Globalno tržište

| Rešenje | Funkcionalnosti / model | Javno zabeležena cena |
|---|---|---|
| [Joy](https://withjoy.com/pricing/) | Sajt za parove, spisak, RSVP; prihod i preko registry/poklona i doplata | Osnovni alat besplatan |
| [WedSites](https://wedsites.com/pricing/) | Sajt, RSVP, planerski alati, više jezika u višim paketima | 39 / 99 / 199 USD jednokratno; 6/12/24 meseca hostinga; RSVP od srednjeg paketa |
| [Wedflip Agency](https://wedflip.com/white-label-wedding-websites) | B2B za sale i agencije, sajtovi pod brendom/domenom partnera; panel i ugrađeni mejlovi zadržavaju Wedflip brend | 35 USD mesečno ili 299 USD godišnje; neograničeni sajtovi |
| [Wedding Planning Assistant](https://planning.wedding/white-label) | White-label alat za aktivne profesionalce; pristup klijentu kao poklon, ne preprodaja pristupa | 120 USD mesečno po aktivnom profesionalnom korisniku |
| [RSVPify](https://rsvpify.com/pricing/) | Poslovni događaji, registracije, RSVP, spiskovi i check-in | Starter 39 USD mesečno |
| [Perfect Venue](https://www.perfectvenue.com/pricing) | Operativni i prodajni sistem prostora, rezervacije, kalendar, portal klijenta | Professional 199 USD/lokacija mesečno pri godišnjoj ili 239 USD pri mesečnoj naplati |

### 4.3. Ideje koje treba preuzeti i unaprediti

- Moj organizator i Plan Sjedenja: ponovljivi rasporedi sale, saradnja sa klijentima i poslovni portal.
- Moj Trenutak: jednokratna naplata, više proslava i nizak prag za uvođenje partnera.
- Seatify i Weddinvite: pregledni paketi, jednostavna pretraga stola, personalizovani prikaz i opcioni moduli.
- Joy i WedSites: lepo mobilno iskustvo, digitalne pozivnice, RSVP po domaćinstvu, više jezika.
- Wedflip: branding partnera, prilagođen gostujući sajt; ne mora se odmah graditi pun white label.
- RSVPify: generički događaji, operativne uloge, check-in i različita prava pristupa.
- Perfect Venue: ideje za budući kalendar, upite, ponude i rezervacije; van MVP-a.
- Dodatno: potvrđena verzija rasporeda, ručna potvrda dolaska kada gost pozove organizatora, izvoz za kuhinju, trajanje pristupa koje je kupcu jasno pre uplate.

Ne treba kopirati tuđi UI, brend ili kod; treba razumeti poslovni tok i napraviti sopstvenu implementaciju. QR, pozivnice, white label i rasporedi nisu sami po sebi tržišna novina. Potencijalna razlika je **besplatna saradnja sa restoranom + generički događaj + praktičan operativni proces + pristupačna jednokratna cena**. Prednost tek treba potvrditi pilotom.

### 4.4. Veličina tržišta i početni fokus

[RZS — zaključeni i razvedeni brakovi, 2025](https://publikacije.stat.gov.rs/G2026/HtmlL/G20261187.html): 29.402 zaključena braka u Srbiji, od toga 7.741 u Beogradskom regionu; pad od 3,2% u odnosu na 2024. Ovi brojevi nisu broj restoranskih svadbi, događaja koji koriste aplikaciju, niti ukupna adresabilna tražnja. Krštenja, rođendani i drugi događaji proširuju mogućnost primene, ali za njih nemamo potvrđene podatke o tržišnom obimu u ovom istraživanju.

Početni fokus je prvi restoran u kojem je prototip već korišćen, zatim sale i restorani u Beogradu i okolini. Radni kriterijum za kasnije partnerstvo: restoran koji ima ponovljiv raspored, odgovornog koordinatora i dovoljno pogodnih događaja (npr. 20+ godišnje; pretpostavka, ne tržišni prosek). Platforma tehnički nije ograničena na taj segment ili lokaciju.

## 5. Korisnici, uloge i pristup

### 5.1. Četiri osnovne korisničke celine

| Portal | Korisnici | Namena |
|---|---|---|
| Platform Admin | Mi, operatori platforme | Partneri, sale, šabloni, događaji, korisnici, plaćanja, podrška i statistika |
| Venue Portal (Restaurant Portal) | Vlasnik, menadžer, koordinator, osoblje | Organizacija prostora i operativni pregled dodeljenih događaja |
| Event Portal (Organizer Portal) | Domaćin, mladenci, roditelji, planeri i saradnici | Gosti, raspored, obroci, protokol, informacije, objava i naplata |
| Guest Portal | Pozvani gosti | Brz pristup odabranim informacijama bez registracije |

Ovo su korisničke celine, ne zahtev za četiri posebna Angular projekta. Korisnik može imati više uloga: npr. domaćin na svom događaju i koordinator u restoranu. Nalog i kontekst pristupa su odvojeni.

### 5.2. Predložene uloge

| Uloga | Pristup i ograničenja |
|---|---|
| Platform Admin | Upravlja platformom i može da kreira nacrt za izabrani objekat i pozove organizatora. Za privatni sadržaj potrebno je zasebno članstvo u događaju sa odgovarajućim pravima. |
| Venue Owner | Upravlja svojim objektom, kreira nacrt za taj objekat i poziva organizatora. Operativni pristup zavisi od aktivacije događaja. |
| Venue Coordinator | Prati povezane događaje svog objekta. Posle aktivacije ima operativni pristup prema dozvolama i može da potvrdi operativnu verziju. |
| Venue Staff | Ograničeni radni prikaz, doček i izvoz prema ulozi; bez finansija i privatnih beleški. Doček radi preko linka sa PIN-om, bez naloga (16.7) |
| Kitchen Staff | Zbirni obroci, potrebne napomene i stolovi, bez nepotrebnih kontakata i ličnih podataka. Radi preko linka sa PIN-om, bez naloga (16.7) |
| Event Owner | Prihvata poziv za konkretan događaj i upravlja pripremom, saradnicima, uplatom i objavljivanjem. |
| Event Editor | Uređuje dozvoljene module; bez prava prenosa vlasništva i naplate osim ako eksplicitno dodeljeno |
| Event Viewer | Pregled svog dodeljenog događaja bez izmene |
| Guest | Javni sadržaj i ograničeni rezultat pretrage ili lični link; RSVP/album kada su uključeni |

MVP može spojiti Staff i Kitchen prikaze u nekoliko dozvola ili izvoznih tipova, ali autorizacija se mora proveravati na serveru. Domaćin ne vidi druge događaje u istom restoranu, restoran ne vidi događaj koji mu nije dodeljen, a gost ne vidi privatni spisak. Preporuke partnera ili fotografi ne dobijaju pristup gostima po automatizmu.

## 6. Generički model događaja

### 6.1. `Event`, ne `Wedding`

Svaki događaj ima naziv koji korisnik slobodno određuje, datum, opciono vreme početka/kraja, lokaciju/lokacije, organizatore, opcioni tip, podrazumevani jezik i izabrane module. Vrsta događaja može ostati `Other` ili prazna ako korisniku nije bitna. Tip predlaže podrazumevane sekcije, tekstove, teme i aktivnosti; **ne ograničava funkcionalnosti**.

| Tip (primeri, ne zatvorena lista) | Primer naziva | Opcioni šablon protokola |
|---|---|---|
| Wedding | Ana i Marko — venčanje | Ceremonija, doček, ručak, prvi ples, torta |
| Baptism / Christening | Krštenje | Crkva, dolazak gostiju, ručak, torta |
| Birthday | 40. rođendan | Doček, večera, torta, muzika |
| Coming of Age | Punoletstvo | Dolazak, muzika, torta, nastavak večeri |
| Anniversary | 25 godina zajedničkog života | Doček, večera, govor |
| Corporate | Godišnja proslava kompanije | Registracija, prezentacija, večera, program |
| Conference / Seminar | Stručni skup | Registracija, sesije, pauza, ručak |
| Graduation / Prom | Proslava diplomiranja | Okupljanje, program, fotografisanje |
| Other / Custom | Bilo koji proizvoljan naziv | Prazan ili korisnički šablon |

Podržati i događaj bez formalnog rasporeda sedenja, bez restorana, bez protokola, bez obroka ili bez javnog sajta do trenutka objave. Ne treba kreirati posebne aplikacije za svadbe, krštenja i rođendane. Svi su isti `Event`, uz drugačiju konfiguraciju.

### 6.2. Model prostora i partnera

- `VenueOrganization` je partnerska organizacija (restoran, hotel, sala ili drugi pružalac prostora); `VenueLocation` je fizička lokacija; `Hall` je sala/prostor; `HallLayoutTemplate` je ponovljivi raspored.
- Jedan partner može imati više lokacija, sala i rasporeda. Jedan objekat u MVP-u može imati samo jednu lokaciju, bez ograničenja u modelu.
- Događaj u MVP-u koristi najviše jedan aktivan glavni raspored sedenja, uz više informativnih lokacija (npr. crkva, restoran, hotel). Istovremeno raspoređivanje gostiju kroz više sala ili sesija je kasnije proširenje.
- Događaj ima sopstveno vlasništvo i članstvo, ne mora zauvek pripadati restoranu. Veza sa partnerom je eksplicitno dodeljena. Organizator može kreirati događaj i bez postojećeg partnera.
- Ako lokacija nije partner, organizator može uneti naziv/adresu i jednostavne stolove sa kapacitetima ili tražiti da pripremimo šablon. Nije obavezan da čeka da restoran pristupi platformi.
- Ako novi restoran prihvati poziv, povezujemo ga sa događajem uz potvrdu organizatora i verifikaciju restorana. Tek tada dobija prava. Ne prikazuje se kao potvrđeni partner bez odobrenja. Ako se saradnja raskine, organizator zadržava svoj događaj i dogovoreni period korišćenja.
- Promena restorana ili šablona ne sme automatski obrisati goste, podatke o obrocima ili stari raspored. Novi raspored se mapira ili ručno dodeljuje uz pregled promena.

### 6.3. Moduli po događaju

| Modul | Podrazumevana namena | Može li se sakriti / isključiti? |
|---|---|---|
| Guests | Spisak i organizacija gostiju | Da, ako događaj ne vodi individualne goste |
| Seating | Dodela stolovima i mapa sale | Da, slobodno sedenje ili događaj bez stolova |
| Meals | Broj i tip obroka | Da |
| Timeline / Schedule | Protokol / program | Da |
| Information / Locations | Lokacije, parking i ostali detalji | Da, uz minimum potrebnih podataka za objavu |
| Guest Page / QR | Javni ili privatno deljeni gostujući prikaz | Objavljuje se po izboru i pravima korišćenja |
| Invitations, RSVP | Pozivnice i potvrda dolaska | Da, faza 2 |
| Album, Guestbook, Partners | Dodatni moduli | Da, kasnije faze |

Konfiguracija funkcija može imati podrazumevane vrednosti po šablonu događaja i dozvoljena prava po planu. Ne razvijati kompleksan sistem dinamičkih pravila ako jednostavni feature flags i podešavanja zadovoljavaju MVP. Sakriven javni modul ne znači brisanje njegovih internih podataka.

## 7. Korisnički tokovi

### 7.1. Standardni tok preko partnerskog restorana

```mermaid
flowchart TD
    A[Organizator rezerviše proslavu u restoranu] --> B[Vlasnik objekta ili platformski admin kreira nacrt i poziva organizatora]
    B --> C[Organizator prihvata poziv i postaje Event Owner]
    C --> D[Izbor šablona sale i tipa događaja po želji]
    D --> E[Unos gostiju, obroka, rasporeda i protokola]
    E --> F[Besplatan preview i ispravke]
    F --> G[Potvrđena uplata aktivira događaj]
    G --> H[Objava odabranih informacija za goste]
    G --> I[Predaja rasporeda restoranu]
    I --> J[Potvrda operativne verzije i izvoz]
    H --> K[Dan događaja: QR, pretraga i informacije]
    J --> K
    K --> L[Završetak, arhiva, izvoz i brisanje prema pravilima]
```

Vlasnik objekta kreira nacrt za svoj objekat, a platformski admin bira partnerski objekat pri kreiranju. Organizator se prijavljuje ili registruje i prihvata poziv za taj događaj. Prihvatanjem dobija članstvo `Owner` i može da priprema goste i raspored pre uplate. Do aktivacije, tim povezanog objekta vidi osnovne podatke i zbirne brojeve iz 8.2.

Objava informacija i potvrda sedenja su odvojene radnje: organizator može objaviti lokaciju i program pre finalnog rasporeda, a pretragu stola uključiti tek kada je spremna.

### 7.2. Odloženi tok — samostalno kreiranje bez partnera

Ovaj tok je planiran za kasnije. Prva verzija koristi partnerski tok iz 7.1.

1. Domaćin sazna za platformu od prijatelja ili preko sajta.
2. Kreira događaj, odabere proizvoljan naziv i unese podatke o lokaciji.
3. Koristi poznati šablon ako je dostupan, ili unosi osnovni spisak stolova i kapacitete; ako raspored nije potreban, isključuje ga.
4. Može predložiti da se restoran priključi. Mi kontaktiramo restoran uz odgovarajući osnov ili organizator sam prosleđuje poziv; nema automatskog povezivanja tuđih podataka.
5. Ako restoran prihvati i potvrdi saradnju, dobija besplatan panel i pristup samo odgovarajućem događaju. Šablon se priprema jednom i koristi za buduće događaje.
6. Ako restoran ne želi platformu, događaj i dalje može koristiti gostujuću stranicu i izvesti raspored za ručnu predaju restoranu.

Ovaj tok je ključ organskog širenja: preporuka postojećeg organizatora može dovesti do novog partnera, bez klasične prodaje licence.

### 7.3. Životni ciklus događaja i verzije

Ne koristiti jedan status da označava uplatu, javnu objavu i potvrdu rasporeda. To su nezavisne dimenzije:

| Dimenzija | Primeri stanja |
|---|---|
| Lifecycle | Draft, Active, Completed, Cancelled, Archived |
| Payment / Entitlement | Unpaid, Pending, Paid, Complimentary, Refunded; pravo korišćenja odvojeno od transakcije |
| Guest page | Unpublished, Published, Suspended/Unpublished, Expired |
| Seating approval | Draft, Submitted, Confirmed, ChangesPending; NotApplicable kada nema restorana ili sedenja |

Potvrđena verzija ima broj, datum, autora i zbirne podatke. Izmena posle potvrde ne menja tiho radni spisak restorana. Domaćin i koordinator vide razlike i potvrđuju novu verziju; gost vidi poslednju namenski objavljenu verziju. Za hitnu promenu na dan događaja obezbediti jednostavan kontrolisani postupak, bez zadržavanja gosta na pogrešnom stolu; tačna politika hitne izmene se dogovara u pilotu. Kada nije povezan partner, domaćin sam finalizuje raspored.

## 8. Faza 1 — MVP

**Cilj:** prvi restoran i organizatori mogu da koriste platformu za stvarne događaje, bez menjanja koda za svaku proslavu. Svi tipovi događaja i osnovna višejezičnost su deo ove faze. Faza 1 se može razvijati kroz nekoliko manjih isporuka; ne mora sve biti gotovo pre prvog kontrolisanog testa.

### 8.1. Platform Admin

| ID | Funkcionalnost | Obim |
|---|---|---|
| ADM-01 | Partner management | Kreiranje, uređivanje, aktiviranje/deaktiviranje partnera; kontakt i osnovni status verifikacije |
| ADM-02 | Lokacije i sale | Više lokacija/sala po partneru, naziv, adresa, kapacitet, fotografija i osnovna konfiguracija |
| ADM-03 | Hall layout templates | Unos šablona sale, stolova, koordinata, kapaciteta, pozadinske slike ili jednostavne šeme; pregled |
| ADM-04 | Event management | Pretraga i filtriranje događaja po partneru, datumu, tipu, životnom i platnom statusu; pristup sadržaju ograničen |
| ADM-05 | Korisnici i dozvole | Članstva, pozivi, deaktiviranje pristupa, dodela uloga, audit |
| ADM-06 | Evidencija plaćanja | Evidencija uplate, iznosa/valute, statusa i datuma, besplatne aktivacije za pilot, povraćaja |
| ADM-07 | Konfiguracija modula | Podrazumevana podešavanja, dostupnost po događaju i tipu, pilot feature flags |
| ADM-08 | Statistika | Broj partnera, aktivnih i završenih događaja, aktivacija, plaćenih/besplatnih događaja i osnovna podrška |
| ADM-09 | Operativna podrška | Evidencija incidenta i promena, pomoć pri kreiranju šablona, oporavak i administrativne akcije sa auditom |

MVP ne zahteva kompleksan CMS, billing engine ili full analytics platformu. Jednostavni administrativni ekrani su dovoljni.

### 8.2. Venue Portal — restoran, sala ili hotel

| ID | Funkcionalnost | Obim |
|---|---|---|
| VEN-01 | Profil partnera | Naziv, logo, adresa, kontakt, fotografije, informacije o dolasku i parkingu. U MVP-u prvo adresa, kontakt telefon i email, kratak opis i informacije o dolasku i parkingu; organizator ih vidi u svom događaju. |
| VEN-02 | Upravljanje događajima | Vlasnik objekta kreira nacrt za svoj objekat. Pregled i pretraga povezanih događaja po datumu. |
| VEN-03 | Pozivanje organizatora | Vlasnik objekta ili platformski admin izdaje poziv za vlasnika konkretnog događaja. U prvoj verziji može da kopira link. Poziv može da istekne ili da se opozove. |
| VEN-04 | Sale i izbor rasporeda | Vlasnik objekta crta šemu svake sale na mreži; događaju dodeljuje jednu ili više sala (npr. oba sprata), a događaj dobija sopstvenu kopiju šeme svake sale |
| VEN-05 | Pregled gostiju | Ukupan broj, pretraga po imenu/stolu, neraspoređeni, otkazani/aktivni i relevantne napomene |
| VEN-06 | Vizuelni raspored | Broj stolova, kapacitet, zauzetost, lista po stolu i mapa |
| VEN-07 | Pregled obroka | Zbir po tipu i stolu, posebne napomene dostupne samo ovlašćenim osobama |
| VEN-08 | Protokol | Pregled satnice događaja, javnih i restoranu namenjenih aktivnosti |
| VEN-09 | Predaja i potvrda | Pregled i potvrda finalnog rasporeda, potvrđena verzija i naknadne izmene |
| VEN-10 | Operativni izvoz | PDF/Excel ili CSV po stolu i abecedi, zbir obroka i kapaciteta, vreme i verzija izvoza |
| VEN-11 | Referral link | Link/QR kojim restoran preporučuje platformu klijentima; identifikacija izvora preporuke bez nepotrebnog praćenja |
| VEN-12 | Pristup osoblja | Menadžer i koordinator preko ličnog naloga; doček i kuhinja preko linka sa PIN-om za jedan događaj (16.7); ne deliti jedan administratorski nalog |

**Šta restoran vidi pre aktivacije.** Dok organizator ne aktivira (plati) događaj, restoran vidi samo osnovne podatke i brojeve: naziv, datum, organizatora, broj gostiju i broj stolova. Spisak gostiju, pretraga po imenu i stolu, raspored po stolovima, obroci (ni zbir po tipu), izvozi i linkovi za doček i kuhinju otključavaju se aktivacijom (8.11). Restoran može podsetiti organizatora na aktivaciju. Namerno ne prikazujemo ni zbir obroka pre uplate, da bi organizator imao jasan razlog da događaj aktivira na vreme.

Restoran ne mora da ponovo crta salu za svaki događaj niti održava paralelne Excel tabele. Vlasnik objekta jednom nacrta šemu svake sale na mreži (usvojeno 1.12.2026, vidi 8.5); pri uvođenju novog objekta admin to može da uradi zajedno sa partnerom. Izmene šeme primenjuju se na nove događaje, ne automatski na postojeće.

### 8.3. Event Portal — kreiranje i osnovna podešavanja

| ID | Funkcionalnost | Obim |
|---|---|---|
| EVT-01 | Preuzimanje događaja | Vlasnik objekta ili platformski admin kreira nacrt uz naziv i datum. Organizator postaje vlasnik kad prihvati poziv. |
| EVT-02 | Podešavanje lokacije | Povezan partnerski objekat, sala i opcioni šablon. |
| EVT-03 | Saradnici | Poziv drugog organizatora, uređivača ili čitaoca; upravljanje pristupom |
| EVT-04 | Podešavanje modula | Uključivanje/isključivanje sedenja, obroka, protokola, informacija i javnih sekcija |
| EVT-05 | Branding i tema | Naslov, fotografija, boje, osnovni font/tema, opcioni logo restorana; nekoliko gotovih tema |
| EVT-06 | Jezik događaja | Podrazumevani i dostupni jezici, prevod slobodnog teksta po potrebi, preview |
| EVT-07 | Dashboard | Broj gostiju, zauzeta mesta, neraspoređeni, obroci, status rasporeda, objave i uplate |
| EVT-08 | Preview i publishing | Mobilni preview, upozorenja za nedovršene podatke, objava/sakrivanje, link/QR, ponovna objava |
| EVT-09 | Upravljanje životnim ciklusom | Promena naziva, otkazivanje, završetak, arhiviranje, izvoz i zahtev za brisanje. Datum se dogovara sa objektom i menja ga objekat (19.1); o promeni datuma se ne šalje mejl, jer se obe strane prethodno dogovore (usvojeno 12.12.2026). |

### 8.4. Guest Management — spisak gostiju

- Ručni unos, izmena, kopiranje i uklanjanje gosta; više osoba može imati isto ime i prezime.
- Jedno polje za ime: ime i prezime ili oznaka (npr. „Fotograf“), ne odvojeno ime i prezime. Kontakt se ne čuva; za pretragu stola nije potreban, a manje ličnih podataka je bezbednije (usvojeno 12.12.2026).
- Bez grupa gostiju (usvojeno 12.12.2026): porodica je više gostiju, a raspoređivanje radi i za više označenih gostiju odjednom. Grupe (domaćinstva) se ponovo razmatraju sa RSVP-om (faza 2), ako jedan odgovor za celo domaćinstvo to zatraži.
- Kategorija: odrasli, dete, beba, angažovani; odvojeno od tipa menija i potrebe za mestom. Aplikacija predlaže „treba mesto“ i „treba obrok“ prema kategoriji (beba: ni jedno ni drugo), a organizator ih menja (npr. beba u stolici za hranjenje). Status dolaska organizator vodi ručno, pre RSVP-a: očekuje se (podrazumevano), nepoznato, ne dolazi (usvojeno 12.12.2026).
- Vrsta osobe „angažovani“ (fotograf, snimatelj, bend, DJ, koordinator), odvojeno od podele na odrasle, decu i bebe: zauzima mesto i obrok, pa ulazi u potrebna mesta i broj obroka, ali ne ulazi u broj pozvanih, ne dobija pozivnicu i ne učestvuje u RSVP-u. Raspoređuje se za sto kao bilo koji gost (usvojeno 11.12.2026).
- Pratnja je poseban gost sa opisnim nazivom (npr. „Pratnja (Marko Marković)“), bez veze sa drugim gostom; kad se ime sazna, naziv se izmeni. Tako se svako zauzeto mesto i obrok računa tačno jednom, bez dupliranja (usvojeno 12.12.2026).
- Obrok po gostu (8.6) i dve odvojene napomene: napomena za objekat (vidi je restoran kad vidi spisak) i privatna beleška, koju vidi samo tim događaja. Potreba za pristupačnim mestom dodaje se kad zatreba (usvojeno 12.12.2026).
- Pretraga, sortiranje i filter po kategoriji, statusu, obroku i stolu; masovne akcije uz potvrdu (promena statusa, brisanje, kasnije dodela stola).
- **Odloženo (12.12.2026), za sada se ne radi:** Excel (.xlsx) i CSV import: preuzimanje šablona, mapiranje očekivanih kolona, pregled pre uvoza, upozorenje o duplikatima i neispravnim redovima, jasan rezultat i mogućnost ispravke. Podržati srpska slova i UTF-8.
- Duplikat imena nije automatski ista osoba; ponuditi proveru, ne automatsko spajanje. Za import (odložen) definisati šta znači ponovno učitavanje istog fajla i omogućiti bezbedan import bez nenamernog dupliranja.
- Export spiska i rasporeda uz autorizaciju; zaštititi CSV/Excel od formula ubačenih kroz imena ili napomene.
- Pravilo otkazivanja: gost koji ne dolazi ne zauzima aktivno mesto ili obrok; zadržavanje istorije i ponovno aktiviranje moraju biti dosledni.

### 8.5. Seating Plan — najvažniji modul

**Šema sale (usvojeno 1.12.2026):** vlasnik objekta (i admin) sam crta šemu svake sale na mreži, bez CAD editora:

- Sala ima naziv, nivo (npr. prizemlje, sprat, terasa), oznaku da li je dostupna bez stepenica, napomenu i dimenzije mreže (kolone × redovi). Objekat može imati više sala; jedna sala ima jednu šemu, bez varijanti (varijante kasnije, ako ih pilot traži).
- Na mreži su stolovi i orijentiri. Sto ima stabilan ID, oznaku/broj, oblik (okrugli, kvadratni, dugački vodoravno ili uspravno), veličinu u poljima mreže, **najveći broj mesta** i opcionu oznaku „poseban sto“ (mladenci, deca). Orijentiri su mali skup: ulaz, bina/mladenci, šank, švedski sto, plesni podijum, stub i „ostalo“ sa obaveznim nazivom (slatki sto, DJ, foto kutak). Orijentir nema mesta i ne ulazi u kapacitet, pa švedski sto nije sto nego orijentir (usvojeno 11.12.2026). Stolovi i orijentiri se ne preklapaju i lepe se za polja mreže.
- Brz unos: „dodaj N stolova istog oblika i maksimuma“; novi stolovi zauzimaju prva slobodna polja, pa se razmeste prevlačenjem. Zbir najvećeg broja mesta svih stolova je kapacitet sale.
- Prevlačenje nikad nije jedini način: pored mape uvek postoji tabela stolova, a izmena kroz dijalog (oznaka, oblik, maksimum, položaj) i pomeranje strelicama rade i tastaturom. Prevlačenje je za tablet i računar; na telefonu se šema ne prevlači: vidi se mapa, a izmene idu kroz spisak i dijaloge (usvojeno 11.12.2026).
- Na stolovima se podrazumevano vidi samo oznaka, da šema bude pregledna. Prekidač „Broj mesta na stolovima“ prikazuje i najveći broj mesta; izbor se pamti na uređaju (usvojeno 11.12.2026). Broj mesta je uvek i u listi stolova, u opisu izabranog stola i u zbiru sale.
- Tehnički: editor koristi gridstack (kao DataBobIQ) i učitava se samo u portalima; mapa za čitanje je običan CSS grid iz istih podataka, pa ne opterećuje stranicu za goste.

**Raspored događaja (više sala usvojeno 12.12.2026):** pri kreiranju događaja (ili kasnije) vlasnik objekta bira jednu ili više sala, npr. oba sprata; ako objekat ima jednu salu, bira se automatski. Događaj može biti i bez sale dok se ne odluči. Događaj dobija sopstvenu kopiju šeme svake dodeljene sale. Vlasnik objekta i admin dodaju sale objekta događaju i uklanjaju ih; „promena sale“ ne postoji: doda se druga sala, a stara ukloni (uklanjanje briše kopiju sa njenim stolovima i nije dozvoljeno dok su za njenim stolovima raspoređeni gosti, P1-11). Svaka kopija ima svoju verziju, ponovno preuzimanje novije šeme svoje sale i ograničenje od 150 stavki. Objekat i admin mogu i da vrate kopiju na šemu sale („Vrati šemu sale“, uz potvrdu): poništavaju se izmene napravljene samo za događaj (stolovi dobijaju položaj i broj mesta iz sale, uklonjeni se vraćaju, dodati se uklanjaju), a nazivi stolova i oznaka „ne koristimo“ koje je dao organizator ostaju za stolove koji ostaju (usvojeno 12.12.2026). Ako objekat obriše salu, događaji zadržavaju njene kopije, a stranica događaja i stranica sale kažu da je sala obrisana iz objekta (novija šema se tada više ne nudi). Uz svaku salu događaja objekat vidi koliko stolova organizator koristi od ukupnog broja („Stolovi u upotrebi: 1 od 2“). Sale događaja prikazuju se po nazivu; ručni redosled (npr. prizemlje pre sprata) se ne uvodi sada. Ako ga pilot objekat zatraži, redosled se čuva na sali objekta, ne na događaju: vlasnik ga podešava u „Sale i rasporedi“ (strelicama, i tastaturom), a svi događaji ga prate (odluka 12.12.2026). Oznake stolova su jedinstvene samo unutar sale, pa se sa više sala sto uvek navodi sa salom („Terasa · 1“). Dok nijedan gost nije raspoređen, kopija se može ponovo uzeti iz šeme sale. Podela posla:

| Radnja na rasporedu događaja | Organizator (vlasnik ili urednik događaja) | Vlasnik objekta i admin |
|---|---|---|
| Dodati salu objekta događaju i ukloniti je | ne | da |
| Označiti sto kao „ne koristimo“ i vratiti ga | da | da |
| Raspoređivati goste za stolove | da | ne |
| Dati stolu naziv za ovaj događaj (npr. „Fotografi i muzika“), bez izmene sale | da | ne |
| Pomerati, dodavati i uklanjati stolove, menjati najveći broj mesta | ne | da |
| Vratiti kopiju na šemu sale (izbori organizatora ostaju) | ne | da |

Organizator vidi sve stolove i ne mora sve da koristi. Broj ljudi za stolom je broj raspoređenih gostiju (do najvećeg broja mesta), pa objekat iz toga zna koliko stolica postavlja. Kad je raspored gostiju gotov, objekat prilagođava salu (pomera stolove, uklanja nekorišćene). Objekat ne može da ukloni sto na kome su gosti niti da mu smanji maksimum ispod broja raspoređenih gostiju; pomeranje je uvek dozvoljeno. Obe strane menjaju isti raspored, pa čuvanje proverava verziju: izmena napravljena u međuvremenu se ne prepisuje, nego se korisniku kaže da učita novo stanje. Verziju menjaju čuvanje šeme (objekat) i novo preuzimanje šeme sale; „ne koristimo“ i naziv stola za događaj su pojedinačne radnje nad jednim stolom, pa ne menjaju verziju i ne poništavaju izmenu šeme koja je u toku. Ponovno preuzimanje šeme iste sale zadržava te izbore za stolove koji potiču iz iste stavke sale (11.12.2026). Posle potvrde restoranu (VEN-09) svaka izmena pravi novu verziju.

**Rad organizatora:**

- Vidi sale koje je objekat dodelio događaju (svaka sa sopstvenom kopijom šeme), uz zbir sala, stolova u upotrebi i mesta preko svih sala, i isključi stolove koji mu ne trebaju.
- Dodaj gosta na sto iz spiska, prevuci između stolova gde je praktično ili koristi dostupnu komandu iz menija (drag & drop ne sme biti jedini način).
- Prikaz neraspoređenih gostiju, slobodnih mesta, zauzetosti i broja posebnih obroka po stolu.
- Dodeljivanje pojedinačno ili za više označenih gostiju odjednom; premeštanje, uklanjanje dodele, pretraga i filtriranje.
- Upozorenje pri prekoračenju kapaciteta i pokušaju duple dodele; predlog je da se takva verzija ne potvrđuje dok se greške ne reše. Fizički kapacitet (najveći broj mesta) menja samo objekat.
- Pregled sale, detalji stola na klik, prikaz legende i oznaka stolova, mogućnost zumiranja/pomeranja na manjim ekranima.
- Na početku dodeljujemo **sto**, ne tačnu numerisanu stolicu; numerisane stolice mogu se dodati kada postoji potreba.
- Događaj sa nepartnerskom lokacijom može imati listu stolova bez grafičkog plana. Gost tada dobija naziv/broj stola, ne izmišljenu mapu.
- Podrška za događaje sa slobodnim sedenjem: modul isključen, nema obavezne dodele.
- Potvrđivanje finalne verzije sa restoranom; poslednja potvrđena i trenutna radna verzija jasno odvojene.

**Važni brojači:**

| Veličina | Značenje |
|---|---|
| Broj pozvanih/evidentiranih osoba | Svi individualni gosti prema aktivnoj definiciji spiska, bez angažovanih; ne mešati sa brojem pozivnica |
| Broj očekivanih gostiju | Oni koji se računaju kao očekivani za događaj |
| Broj potrebnih mesta | Aktivni gosti kojima treba fizičko mesto, uključujući decu sa stolicom i angažovane |
| Broj dodeljenih mesta | Aktivna mesta koja imaju dodeljen sto |
| Broj obroka | Gosti kojima je potreban obrok, po tipu |
| Broj naplativih obroka | Prema dogovoru restorana i organizatora; nije nužno jednak broju ljudi ili stolica |

Primer: dve odrasle osobe i dete mogu imati tri stolice, ali beba bez stolice/obroka povećava broj osoba na četiri. Dete može imati dečji meni i drugačiji obračun. Ako gost ne dolazi, njegove rezervacije mesta i obroka se ne računaju. Operativni pregled mora pokazati jasno šta se broji, a ne samo jedan ukupan broj.

### 8.6. Meal Management — posebna ishrana i operativni izveštaji

Početne opcije: standardni, vegetarijanski, veganski i drugi meni; predlog dodatnih opcija su dečji meni, bez obroka i prilagođeni tip restorana. Tipovi nisu vezani za vrstu događaja. Restoran može definisati dozvoljene opcije i nazive; organizator bira po gostu. `Other` može imati opcionu kratku napomenu uz jasnu kontrolu pristupa. Ako se meni ne vodi, modul se isključuje.

- Zbir po tipu obroka i stolu; izveštaj za kuhinju i koordinatora, sa verzijom i datumom.
- Angažovani su u izveštaju posebna stavka (npr. „Angažovani: 5 obroka, sto 4“), jer se obično služe u pauzi i često drugačije naplaćuju; u naplativim obrocima su prikazani odvojeno (usvojeno 11.12.2026).
- Jasno razdvojiti podrazumevani meni od još neizabranog (nepoznatog). Ne prepisivati nepoznato kao potvrđen izbor.
- Napomena o posebnom obroku namenjena restoranu nije javna, niti se prikazuje drugom gostu.
- Preferencija vegetarijanskog/veganskog menija nije automatski zdravstveni podatak. Alergije i medicinske dijete mogu otkriti zdravstveno stanje; ne uvoditi njihovo detaljno prikupljanje bez posebne analize pravnog osnova, bezbednosti, pristupa i postupanja restorana. U pilotu koristiti minimalne operativne informacije i poseban dogovor sa restoranom, ne slobodne medicinske opise.
- Aplikacija ne garantuje da je hrana bez alergena; odgovarajuća potvrda i priprema ostaju odgovornost restorana prema dogovoru i propisima.

### 8.7. Event Timeline / Schedule — protokol bilo kog događaja

- Ručno dodavanje, izmena, brisanje i redosled aktivnosti; vreme ili vremenski raspon, naslov, opis, opciona ikonica i lokacija.
- Opciona javna vidljivost; privatne radne aktivnosti za organizatora/restoran nisu na gostujućoj stranici.
- Generički nazivi i šabloni: dolazak gostiju, početak programa, ceremonija, ručak/večera, govor, pauza, torta, prvi ples, nastup, završetak ili proizvoljna aktivnost.
- Aktivnost može preći ponoć; čuvati datum/vreme uz odgovarajuću vremensku zonu.
- Prevodi korisničkog sadržaja za izabrane jezike. Ako nema vremena, omogućiti prikaz sekvence aktivnosti bez izmišljene satnice.
- Promena satnice i preview pre objave. Restoran vidi ažurnu operativnu verziju i svoje aktivnosti.

### 8.8. Event Information — informacije za goste

- Naziv događaja, datum, početak, opciono vreme završetka, kratak opis i dobrodošlica.
- Jedna ili više lokacija (ceremonija, sala, okupljanje, smeštaj), adresa i link za navigaciju na Google Maps ili drugu mapu; nije potreban skup embedded map servis u MVP-u.
- Parking, ulaz, javni prevoz, pristupačnost, dress code, posebne napomene, kontakt namenjen gostima i FAQ.
- Fotografija ili osnovni vizuelni identitet događaja; opciono informacije o restoranu.
- Slobodne tekstualne sekcije, prilagodljiv redosled i kontrola vidljivosti; osnovna sanitizacija sadržaja.
- Mogućnost da osnovna stranica događaja služi kao jednostavna informativna pozivnica. Kompletan dizajner pozivnica i RSVP dolaze u fazi 2.

### 8.9. Guest Portal — javni ili linkom zaštićen prikaz

**Glavni princip:** gost otvara stranicu bez korisničkog naloga, bez aplikacije i bez obavezne prijave. Stranica mora raditi dobro na telefonu i sporijem internetu.

- Jedinstveni, nepredvidivi URL događaja ili kontrolisani pristupni link; opcioni čitljiv slug kao dekorativni deo URL-a, ne kao mehanizam autorizacije.
- QR kod za zajednički ulazni prikaz, digitalno deljenje i preuzimanje za štampu. QR ostaje isti tokom normalnih izmena; opoziv/rotacija u slučaju zloupotrebe mora biti moguća.
- Pretraga imena i prezimena, sa pravilima normalizacije velikih/malih slova i dijakritike; predlog je tačna normalizovana pretraga, ne javni autocomplete svih imena.
- Rezultat: broj/naziv stola i, ako postoji, istaknuti sto na šemi sale. Nema javnog kompletnog spiska, kontakata, obroka ni privatnih beleški. Kod istih imena koristiti lični kod/link ili pomoć osoblja, ne otkrivati druge ljude ili njihove telefone.
- Ako raspored još nije objavljen, prikazati jasnu poruku; ako gost nema sto, uputiti ga organizatoru ili dočeku. Ako nema sedenja, pretraga se ne prikazuje.
- Prikaz protokola, lokacije, parkinga, ostalih informacija, jezika i teme; po izboru uključene sekcije.
- Pristupačan prikaz: veliki tekst, kontrast, razumljive poruke, bez oslanjanja samo na boju, podrška tastaturi i čitačima ekrana.
- Ograničenje indeksiranja javnog sadržaja (`noindex`) i cache politike; ne tretirati `noindex` kao zaštitu. Javni QR je po prirodi deljiv, pa pretraga mora imati zaštitu od enumeracije. Za događaje koji traže veću privatnost ponuditi pristupni kod ili personalizovan link.

Primer strukture (ne konačan dizajn):

```text
[ Naziv događaja ]
[ Datum i dobrodošlica ]                 [ SR | EN ]

Pronađite svoj sto    [ ime i prezime ] [ Pretraži ]
  Sto 12  →  [ pogledaj plan sale ]

Program / Protokol    → satnica
Lokacija i parking    → navigacija
Dodatne informacije   → kontakt, uputstva
```

### 8.10. Potvrda, izvoz i dan proslave

- Organizator šalje raspored na potvrdu. Sistem validira kapacitet, neraspoređene aktivne goste, nedostajuće menije i nekonzistentne dodele prema podešavanjima. Upozorenja i blokirajuće greške treba razlikovati.
- Restoran potvrđuje raspored ili vraća na doradu; postoji verzija i trag ko je šta potvrdio.
- Naknadne izmene su vidljive: premešten, dodat, otkazan gost, promena obroka ili kapaciteta. Osnovna oznaka promena u MVP-u; detaljan diff i izveštaji u fazi 2.
- Izvoz: pregled po stolu, abecedni spisak, zbir kapaciteta, zbir obroka, plan sale za štampu. PDF za radni dokument i Excel/CSV za dalju obradu; svaki izvoz ima vreme i verziju.
- Domaćin dočeka i restoran mogu unapred preuzeti lokalni rezervni dokument. Ako internet ne radi, koriste poslednju preuzetu verziju; dokument nije automatski sinhronizovan offline.
- Gostujući link ne zavisi od aktivne sesije organizatora ili restorana. Već uplaćena proslava ne gubi pristup samo zato što partner prestane da koristi platformu.

### 8.11. Plaćanje i objava u MVP-u

- Besplatno kreiranje nacrta, isprobavanje modula, priprema i privatni preview.
- Vlasnik događaja plaća jednokratno po događaju. Potvrđena uplata aktivira pravo javne objave i operativnog pristupa za povezani objekat. Objava ostaje zasebna radnja organizatora.
- **Aktivacija otključava operativni deo, ne samo stranicu za goste.** Najveća vrednost za restoran je dan proslave: doček brzo pronalazi gosta i njegov sto, kuhinja vidi obroke po stolovima. Zato uplata otključava: spisak gostiju i raspored po stolovima za restoran, pretragu za doček, obroke po stolovima i ukupno za kuhinju, izvoz u PDF i Excel (i za organizatora) i objavu stranice za goste sa QR kodom. Pre uplate restoran vidi samo osnovne podatke i brojeve (8.2), bez imena, rasporeda i zbira obroka. Tako ni restoran ni organizator ne mogu da koriste platformu na dan proslave bez aktivacije.
- Za prvi pilot platformski admin ručno evidentira potvrdu uplate ili odobrenu besplatnu pilot aktivaciju. Integracija naplate sledi nakon izbora pravnog i računovodstvenog modela.
- API proverava aktivaciju konkretnog događaja i odgovarajuće aktivno članstvo korisnika u povezanom objektu pri svakom pristupu operativnim podacima ili izvozu.
- Potvrda plaćanja, iznos, valuta, račun/potvrda prema važećim obavezama; uspešna uplata aktivira pravo korišćenja konkretnog događaja.
- Izmena liste, prevoda, rasporeda, ponovna objava i pomeranje datuma istog događaja u okviru dogovorenih uslova ne naplaćuju se kao novi događaj.
- Događaj sa besplatnim pilot pravom razlikovati od uplaćenog događaja u statistici; restoranu se ništa ne naplaćuje.

## 9. Višejezičnost od prve verzije

**Multilingual support je core zahtev, ne faza 3.** Odnosi se na sva četiri portala, poruke, validaciju, korisničke informacije, šablone i izvoz gde je primenljivo. Predlog početnih jezika: srpski (latinica), engleski, uz srpsku ćirilicu kao poželjni treći locale u prvoj verziji. Nemački i drugi jezici dodaju se po tražnji. Konačan spisak prvih locale-a ostaje otvoren.

### 9.1. Razdvojiti tri stvari

| Vrsta jezika | Primer | Pravilo |
|---|---|---|
| UI locale korisnika | Koordinator koristi `sr-Latn`, gost `en` | Jezik interfejsa ne menja jezik drugih korisnika |
| Podrazumevani jezik događaja | Organizator podesi `sr-Latn` | Određuje početni prikaz i fallback sadržaja |
| Prevodi sadržaja događaja | Naziv, pozivnica, protokol, parking, FAQ | Uređuju se zasebno po jeziku; imena gostiju se ne prevode |

Gost može promeniti jezik bez prijave. Ako događaj ima više jezika, može se inicijalno koristiti korisnikov/browser locale ako je podržan; inače podrazumevani jezik događaja. Ako konkretan prevod sadržaja ne postoji, prikazati original/podrazumevani jezik umesto praznog teksta. Ne predstavljati automatski prevod kao potvrđen od strane organizatora.

### 9.2. Funkcionalni zahtevi

- UI prevodni ključevi za navigaciju, tabele, forme, validaciju, obaveštenja, prazna stanja, greške i pristupačne oznake; bez hardkodiranih vidljivih tekstova u komponentama.
- Lokalizovani tipovi događaja, obroka, statusa i podrazumevanih šablona. Tehnički kodovi (`VEGAN`, `WEDDING`, `CONFIRMED`) su nezavisni od prevedenih naziva.
- Domaćin može odabrati dostupne jezike i uneti prevode naziva, opisa, aktivnosti, lokacija i drugih sekcija; original uvek ostaje sačuvan.
- Datum, vreme, brojevi, valuta i množina formatirani prema locale-u. Vremenska zona događaja (npr. `Europe/Belgrade`) je nezavisna od jezika i korisnikove lokacije.
- Podrška za Unicode, srpsku latinicu i ćirilicu, imena sa dijakritikom, pretragu bez dijakritike i po potrebi transliteraciju za srpska pisma. Čuvati originalni oblik imena; normalizacija je samo za pretragu, nije jedinstveni ključ identiteta.
- QR/link ne menja događaj kada gost promeni jezik. Jezik se može sačuvati lokalno ili kao bezbedan parametar; ne zahtevati ponovnu prijavu.
- PDF/Excel izvoz za restoran može imati odabran jezik; Excel format podataka ostaje mašinski upotrebljiv. E-mail pozivi, kasnije RSVP/obaveštenja i pravni tekstovi treba da prate locale.
- Testiranje dužih prevoda, fallback-a, ćirilice i latinice, datuma, sortiranja, čitljivosti mobilnog UI-a i štampanih izlaza. Ako se uvode RTL jezici, dodati odgovarajući layout; nema potrebe da se odmah isporuče svi jezici.

### 9.3. Tehnički pristup

Angular: izabrati rešenje za runtime promenu jezika, npr. biblioteku za prevode sa JSON katalozima (ili drugi provereni pristup), odvojeno od Angular `LOCALE_ID` formatiranja i mehanizma lokalizacije. Ne zaključavati biblioteku pre tehničkog izbora. .NET: `CultureInfo`, lokalizovani resursi za server poruke/obaveštenja, stabilni kodovi grešaka za klijentski prevod. Baza: lokalizovani korisnički sadržaj kroz `EventTranslation` i prevode aktivnosti/sekcija ili jasno definisan JSON model; ne praviti zasebnu kolonu za svaki budući jezik. Koristiti standardne BCP 47 oznake locale-a.

Pravila fallback-a i izbor locale-a dokumentovati, obezbediti prevodne ključeve u CI proveri, i ne koristiti jezik kao kriterijum za autorizaciju. Automatski prevod/AI može biti pomoć u kasnijoj fazi, uz pregled domaćina i bez nepotrebnog slanja ličnih podataka.

## 10. Faza 2 — pozivnice, RSVP i organizacija

**Cilj:** proširiti osnovni proizvod u alat koji organizator koristi od početka pripreme događaja, a ne tek prilikom raspoređivanja gostiju. Faza se primenjuje na sve vrste događaja.

### 10.1. Digital Invitations

- Više gotovih tema i dizajnerskih šablona za venčanja, rođendane, krštenja, poslovne događaje i univerzalne proslave; proizvoljan tekst i fotografije.
- Uređivanje pozivnice, redosleda sekcija, boja, fontova, uvodnog teksta i lokacija; mobile preview na svim jezicima događaja.
- Zajednički link/QR ili personalizovani link za gosta/domaćinstvo. Personalizacija pozdravom i imenom samo gde je primerena; bez javnog izlaganja kompletnog spiska.
- Ručno deljenje preko Vibera, WhatsApp-a, SMS-a, e-maila i drugih aplikacija; kopiranje linka i preuzimanje QR koda. Automatizovano slanje tek kada rešimo troškove, saglasnosti i isporučivost.
- Odbrojavanje do događaja, dugme za dodavanje u kalendar (`.ics`), mapa i navigacija, informacije o parkingu i odgovoru na poziv.
- Praćenje poslatih poziva (ručni status ili pouzdano potvrđena isporuka gde postoji integracija); ne predstavljati samo klik na dugme za deljenje kao dokaz isporuke.
- Pozivnica i gostujuća stranica koriste iste podatke o događaju, bez dvostrukog unosa. Mogu imati različit prikaz u zavisnosti od faze događaja: poziv, priprema, dan događaja, zahvalnica.

### 10.2. RSVP — potvrda dolaska

- Dolazim / ne dolazim / još nisam siguran (opciono), rok za odgovor i mogućnost kasnije izmene do zaključavanja.
- RSVP za pojedinca ili celo domaćinstvo; svaki član može odgovoriti drugačije. Dozvoljen broj pratilaca, imenovanje pratnje, broj odraslih/dece/beba.
- Izbor menija po osobi i relevantne kratke napomene, kada ih organizator/restoran omogućavaju.
- Jedinstven, opoziv i vremenski ograničen personalizovani link ili kod; ne dozvoliti potvrdu za tuđeg gosta preko javne pretrage imena.
- Ručna potvrda organizatora/koordinatora za goste koji odgovore telefonom ili ne koriste internet, sa istorijom izmene.
- Automatsko ažuriranje guest liste i dashboarda. Status odgovora ne sme samostalno rasporediti gosta za sto ili promeniti potvrđeni raspored bez odgovarajućeg obaveštenja.
- Filtriranje gostiju koji nisu odgovorili, rokovi, podsetnici i izvoz; kontrola učestalosti i kanala komunikacije.
- Zbir pozvanih, potvrđenih, odbijenih i neodlučnih, uz odvojeni prikaz domaćinstava i osoba.

### 10.3. Event Dashboard, Budget & Checklist

- Statistika planiranja: broj pozvanih, očekivanih, potvrđenih, otkazanih, dodeljenih i nedodeljenih mesta; trend promena bez zbunjujućih agregata.
- Jednostavan planer budžeta: kategorije, planirani i stvarni troškovi, avansi, plaćeno/preostalo, proizvoljna valuta i napomene. Troškovi proslave su privatni, restoran ih ne vidi osim eksplicitno podeljenih stavki.
- Checklist obaveza, odgovorna osoba, rok, status i podsetnici. Šabloni po tipu događaja, bez obaveznih svadbenih obaveza na rođendanu ili poslovnom događaju.
- Pregled približavanja rokova za RSVP, konačan broj gostiju, potvrdu menija, raspored i objavu.
- Interni kontakti za organizaciju: restoran, fotograf, dekoracija, muzika; kasnije povezivanje sa katalogom partnera.

### 10.4. Advanced Seating Editor

- Osnovni editor na mreži (stolovi, orijentiri, prevlačenje, veličina u poljima) ulazi u MVP (8.5, usvojeno 1.12.2026). Ovde ostaje napredno: rotacija pod proizvoljnim uglom, slobodni oblici i dimenzije izvan mreže.
- Vizuelni elementi: ulaz, izlaz, bina, šank, plesni podijum i druge oznake prostora; ne predstavljati grafički editor kao sertifikovanu bezbednosnu ili evakuacionu mapu.
- Promena broja i kapaciteta stolova uz dogovorenu autorizaciju partnera; numerisane stolice ako su stvarno potrebne.
- Više varijanti rasporeda za isti događaj, kopiranje, poređenje i objava jedne verzije. Undo/redo, osnovni snap/grid i prečice gde su korisne.
- Predlog rasporeda prema grupama, kapacitetima i ograničenjima (npr. porodica zajedno, određene grupe odvojeno), prvo deterministički; AI opcija kasnije, obavezna potvrda organizatora.
- Detaljniji pregled promena potvrđenog rasporeda i praktični izveštaji za kuhinju/doček.

Ne razvijati napredni editor ako većina partnera može da koristi nekoliko predefinisanih planova. Ako se u pilotu pokaže da je RSVP najtraženiji, pomeriti ga ranije od budžeta ili naprednog editora.

## 11. Faza 3 — dodatna vrednost

| ID | Funkcionalnost | Predloženi obim |
|---|---|---|
| EXT-01 | QR Photo Album | Gosti preko QR/linka postavljaju fotografije; organizator pregleda, preuzima, moderira i briše |
| EXT-02 | Video Messages | Kratke video-čestitke i poruke, ograničene veličine i trajanje |
| EXT-03 | Digital Guestbook | Čestitke, utisci i poruke, opcioni potpis, moderacija i izvoz |
| EXT-04 | Thank You Cards | Digitalne zahvalnice, opcione personalizacije, deljenje i štampa |
| EXT-05 | Music Requests | Gosti predlažu pesme; organizator/DJ pregleda i odobrava, bez reprodukcije muzike u aplikaciji |
| EXT-06 | Live Announcements | Obaveštenja o aktivnostima, npr. početak programa ili promena lokacije; bez obaveznog push-a |
| EXT-07 | Guest Check-in | Osoblje označava dolazak, ručno ili QR kodom; različito od RSVP-a, bez obavezne identifikacije svih gostiju na ulazu |
| EXT-08 | Accommodation | Preporuke smeštaja, kontakt, udaljenost i navigacija, bez rezervacija u aplikaciji u ovoj fazi |
| EXT-09 | Transportation | Prevoz, taksi, shuttle, uputstva i eventualno raspored polazaka |
| EXT-10 | Expanded languages | Nemački i dodatni jezici prema potražnji; proširenje postojeće MVP i18n arhitekture, ne novo uvođenje višejezičnosti |
| EXT-11 | Custom Domain / branding | Opcioni domen događaja ili partnera, naprednije teme i dizajn po meri; automatizacija TLS-a kasnije |
| EXT-12 | Printable materials | QR stalak za ulaz, kartice za stolove, oznake, štampani plan i eventualno priprema grafike po meri |

### 11.1. QR album kao posebno zanimljiv modul

Gost skenira zajednički QR, dobija kratko objašnjenje i može da doda fotografije bez naloga. Organizator ima privatni pregled i download. Javni album (ako postoji) nije podrazumevan; objava fotografija je poseban izbor. Sadržaj se čuva u object storage-u, ne u relacionoj bazi. Potrebni su ograničenja prostora, tipa/veličine fajla, broja upload-a, roka čuvanja, kontrola zloupotrebe i odgovarajuća pravila privatnosti. Metadata i status moderacije su u bazi.

Album, video i masovne poruke imaju direktne troškove. Ne obećavati neograničeno čuvanje ili neograničen video za istu jednokratnu cenu. Razmotriti jasno definisan dodatak koji pokriva troškove. QR za album može biti isti događajni QR sa posebnom sekcijom ili odvojen QR po potrebi.

## 12. Faza 4 — partneri i preporuke

**Cilj:** organizator dobija korisne lokalne preporuke za pripremu bilo kog događaja. Prvo katalog i kontakti, ne kompleksan marketplace. Jednostavan katalog može se pomeriti u fazu 2/3 ako prvi restoran već ima listu saradnika i nema potrebe za posebnim razvojem.

### 12.1. Kategorije usluga

| Kategorija | Primeri |
|---|---|
| Dekoracija i kićenje | Stolovi, ulaz, baloni, pozadine, tematska dekoracija |
| Fotografija i video | Fotograf, snimatelj, kratki video, dron ako je dozvoljen |
| Muzika | Bend, DJ, akustični nastup, ozvučenje |
| Torte i poslastičarnice | Torte, slatki sto, kolači |
| Cvećare | Cveće, buketi, aranžmani |
| Prevoz | Vozila, transfer, taksi, organizovani prevoz |
| Frizeri i šminkeri | Priprema za svečane događaje |
| Photo booth | Kabina, ogledalo, rekviziti, štampa fotografija |
| Pokloni za goste | Personalizovani pokloni, zahvalnice, suveniri |
| Smeštaj | Hoteli, apartmani, pansioni za goste |
| Zabava i animatori | Dečji animatori, voditelji, drugi programi |
| Ostalo | Proizvoljne kategorije za buduće tipove događaja |

### 12.2. Funkcionalnosti kataloga

- Profil pružaoca usluge: naziv, kategorija, opis, fotografije, grad/region, okvirne cene ako ih pružalac objavi, telefon, web sajt i društvene mreže, jezici i tipovi događaja.
- Restoran može predložiti svoje saradnike i označiti ih kao preporuke tog restorana; platforma može dodati nezavisne preporuke. Jasno razlikovati ko preporučuje konkretnog pružaoca.
- Pretraga po kategoriji, lokaciji i relevantnosti za događaj; čuvanje favorita i kontakt putem spoljnog kanala.
- Odobrenje profila, ispravka netačnih podataka, deaktiviranje zastarelih kontakata i osnovna moderacija.
- Nema automatskog deljenja podataka o gostima ili budžetu sa pružaocima usluga.
- Za početak besplatan upis relevantnih saradnika. Ako kasnije postoji plaćena promocija ili provizija, mora biti jasno označena, transparentna i bez narušavanja korisnosti preporuka.
- Ocene, upiti za ponudu i provera stvarnog iskustva tek nakon definisanja moderacije, kriterijuma i zaštite od lažnih ocena.

## 13. Faza 5 — širenje platforme

**Napomena:** generički tipovi događaja nisu faza 5; oni su dostupni od prve verzije. U ovoj fazi razvijamo napredne poslovne tokove, ne osnovnu podršku za rođendane ili krštenja.

| Oblast | Funkcionalnosti |
|---|---|
| Venue Discovery | Katalog i pretraga restorana/sala po lokaciji, kapacitetu i opcijama |
| Availability | Kalendar slobodnih termina, više sala i lokacija, pravila dostupnosti |
| Reservations | Upit, privremena rezervacija termina, potvrda i otkazivanje |
| Offers | Ponude, paketi menija, poređenje, izvoz i prihvatanje |
| Deposits & Payments | Avansi i depoziti, evidencija/potvrda, integracija sa provajderima uz pravne i finansijske provere |
| Marketplace | Upiti pružaocima usluga, odgovori, upoređivanje ponuda, eventualne rezervacije; model tek nakon validacije |
| Vendor Portal | Zaseban pristup partnerima za uređivanje profila, upite i dostupnost |
| Professional Organizers | Agencije, više događaja po organizatoru, timovi, napredne dozvole i eventualni paketi |
| Advanced Event Operations | Više sala/sesija, registracija, numerisana mesta, check-in u većem obimu, dodatni poslovni tokovi |
| Integrations | Kalendar, e-mail, booking/CRM, POS ili drugi sistemi kada postoji stvarna potreba |
| AI Assistant | Predlog rasporeda, plan obaveza, protokol, sadržaj pozivnice, budžet, prevod i pomoć pri uvozu; organizator odobrava rezultate |

AI ne treba da bude prvi prodajni argument, niti uslov za rad osnovnih funkcija. Pri slanju podataka eksternom AI servisu proveriti pravni osnov, ugovore, minimizaciju, mesto obrade i mogućnost izostavljanja identifikatora. U osnovnom planiranju često su dovoljna deterministička pravila. Bez automatskog donošenja odluka o gostima, premeštanja potvrđenih rasporeda ili slanja poruka bez odobrenja.

## 14. UX i dizajn

### 14.1. Zajednički design system

- Jednostavan i konzistentan dizajn, jasna hijerarhija, responzivnost, komponente za tabele, filtere, forme, dijaloge, badge statuse i prazna stanja.
- Angular Material i zajednički design tokens kao predlog. Odvojiti operativni neutralni admin izgled od prilagodljivog izgleda gostujuće stranice.
- Osnovne teme (svetla, elegantna, neutralna, moderna/poslovna), boje i naslovna fotografija. Bez kompleksnog drag-and-drop website builder-a u MVP-u.
- Obavezno dovoljno kontrasta, čitljiv tekst, vizuelni i tekstualni statusi, tastatura, fokus, podrška čitačima ekrana i pristupačne alternative za drag & drop i grafičku mapu.
- Sve greške i potvrde lokalizovane; greška treba da kaže šta je problem i kako ga korisnik rešava, npr. koji Excel red nije validan ili koji sto je prepun.
- Brza pretraga i jednostavne masovne akcije; na stolu uvek vidljivi broj zauzetih i slobodnih mesta.
- Mobilni gostujući portal izuzetno lagan: mala količina JS-a, optimizovane slike, bez obaveznih fontova sa sporih eksternih servisa, bez dodatnih koraka za pretragu.

### 14.2. Predlog navigacije

| Platform Admin | Venue Portal | Event Portal | Guest Portal |
|---|---|---|---|
| Dashboard | Dashboard | Overview | Početna |
| Partners | Events | Guests | Pronađi sto (ako je uključeno) |
| Locations & Halls | Halls / Layouts | Seating | Protokol |
| Layout Templates | Guest & Meal Overview | Meals | Lokacija i parking |
| Events | Staff | Timeline | Informacije |
| Users | Profile | Information | Izbor jezika |
| Payments | Referral | Appearance & Languages | Pozivnica / RSVP (kasnije) |
| Statistics / Support | Exports | Publish & Payment | Album / Guestbook (kasnije) |
| Configuration | Settings | Collaborators / Settings | — |

Navigacija se prilagođava uključenim modulima i dozvolama. Nemoj prikazivati menije za funkcije koje ne postoje u trenutnoj fazi. Kolone su sekcije jedne zajedničke leve navigacije prijavljenog korisnika, a ne odvojeni meniji (16.7.2). Nazivi na ekranu se prevode; engleski nazivi ovde služe kao radni pojmovi za razvoj.

### 14.3. Primeri korišćenja

- **Venčanje:** 180 gostiju, predefinisani raspored sale, 18 stolova, vegetarijanski i veganski meniji, crkva/građanska ceremonija/torta, QR na ulazu. Isti modul radi za svadbu bez crkve ili bez torte.
- **Krštenje:** 45 gostiju, šest stolova, dečji meniji, crkva i ručak. Naziv događaja i satnica odgovaraju krštenju, bez svadbenih sekcija.
- **Rođendan:** 30 gostiju, slobodno sedenje, samo lokacija, parking i program. Seating i Meals isključeni; stranica radi normalno.
- **Poslovni događaj:** 120 osoba, engleski/srpski sadržaj, registracija i ručak, stolovi ili bez dodele. Kasnije RSVP i check-in. Privatni podaci zaposlenih nisu javni.
- **Privatna proslava u nepartnerskoj sali (odloženi tok):** domaćin unosi naziv/adresu i osnovne stolove, izvozi raspored i opciono poziva restoran na saradnju.

Ovo su sintetički primeri za UX i testiranje, ne realni klijenti ili potvrđeni događaji.

### 14.4. Boje, font i izbor palete

**Odluka (29.11.2026):** aplikacija (portali, restoran, doček, kuhinja) koristi paletu **„Šljiva“**: tamna šljiva kao glavna boja na toplim, skoro belim pozadinama. Utisak je miran i profesionalan, ali topliji i svečaniji od hladnog poslovnog izgleda. Paleta je izabrana poređenjem četiri predloga na pravim ekranima (Indigo, Šljiva, Žalfija, Ponoć i pesak). Sve boje prolaze kontrast prema WCAG 2.2 AA u svetloj i tamnoj temi. Boje statusa (zelena, narandžasta, crvena, plava) ne zavise od palete. „Event Platform“ je i dalje radni naziv; kada se izabere konačan brend, paleta se usklađuje sa njim.

**Tamna tema (12.12.2026):** tamna tema je **„Šljiva i zlato“**, „večernje izdanje“ iste palete: pozadine tamne šljive i zlato boje šampanjca kao glavna boja (dugmad, izbor, fokus, linkovi, ivice stolova). Šljiva nosi brend u obe teme, a zlato tamnu temu čini svečanijom. Izabrana je poređenjem tri predloga na pravim ekranima (dublja šljiva sa roze, šljiva i zlato, šampanjac na crnoj). Zlato ostaje akcenat, nikad velika površina; izabrane stavke (trenutna stranica, izabrani red, izabrana opcija u grupi dugmadi) dobijaju svetliju šljivu, jer zlato preko šljive deluje mutno braon. U tamnoj temi je boja upozorenja narandžasta, da se ne pomeša sa zlatom. Sve boje prolaze kontrast prema WCAG 2.2 AA.

**Font (29.11.2026):** naslovi i naziv aplikacije koriste **Lora**, topao i čitljiv serif. Tekst, dugmad, polja i tabele ostaju u sistemskom fontu, zbog čitljivosti i brzine. Lora je izabrana poređenjem sa Playfair Display i Cormorant Garamond na pravim ekranima: jasna je i na manjim naslovima, na telefonu i u tamnoj temi, i deluje svečano, ali ne samo „venčano“. Ima latinicu sa našim slovima i ćirilicu. Font se isporučuje sa našeg servera (bez spoljnih servisa) i preuzima se samo pismo koje stranica koristi.

Svečaniji fontovi (Playfair Display, Cormorant Garamond) bolje pristaju **stranici za goste**, kao deo teme događaja (EVT-05): tamo je naslov krupan i jednokratan. To je ideja za kasnije; aplikacija ostaje na Lori.

**Mogućnosti za kasnije (nije u MVP-u).** Izbor boja ima tri nivoa različite vrednosti:

| Nivo | Ko bira | Gde važi | Vrednost | Status |
|---|---|---|---|---|
| Tema događaja | organizator | stranica za goste | najveća: gosti vide boje proslave | već planirano (EVT-05) |
| Paleta objekta | restoran | portal objekta, doček i kuhinja | restoran dobija „svoj“ alat; moguć argument u prodaji | kandidat za fazu 2 |
| Lična paleta | svaki korisnik | ono što taj korisnik vidi | najmanja; slabi prepoznatljivost brenda | tek ako korisnici traže |

Pravila ako se uvede:

- Samo gotove, proverene palete (3–4), bez slobodnog izbora boje, da kontrast uvek bude dovoljan.
- Boje statusa ostaju iste u svim paletama.
- Paleta objekta ili korisnika ne menja temu stranice za goste; nju određuje događaj.
- Svaka nova paleta se proverava u svetloj i tamnoj temi na ključnim ekranima pre objave.
- Izbor se čuva na nalogu ili objektu, da važi na svim uređajima.

Tehnički pristup je opisan u `event-platform-web/docs/UI_ARCHITECTURE.md`.

## 15. Poslovni model, cene i finansije

### 15.1. Aktuelni poslovni model — partner besplatno, organizator plaća

| Učesnik | Predložena naplata | Usluga |
|---|---|---|
| Prvi restoran | 0 RSD | Partner portal, šabloni, povezani događaji, pregled i radni izvozi |
| Naredni restorani | 0 RSD za osnovni portal (predlog) | Isti osnovni model, bez obavezne licence, uslovljavanja ili provizije |
| Organizator bilo kog događaja | 2.990 RSD jednokratno (test cena) | Pravo korišćenja jednog događaja, gosti, stolovi, obroci, program, informacije, gostujući sajt i QR |
| Gost | 0 RSD | Pristup deljenom sadržaju bez registracije i instalacije |

Predlog je jedna jednostavna cena po događaju, bez mesečne pretplate i bez naplate po gostu. Besplatna priprema i preview omogućavaju organizatoru da vidi vrednost pre kupovine. Za male proslave bez sedenja eventualno testirati jeftiniju opciju tek ako se pokaže da je osnovni paket prevelik ili preskup; ne komplikovati MVP sa mnogo paketa.

Uplata organizatora otključava i ono što koriste restoran, doček i kuhinja (8.11). Restoran zato ima interes da organizator aktivira događaj na vreme, a organizator plaća za alat koji olakšava ceo dan proslave, ne samo za stranicu za goste.

Prvi restoranski partner nije dužan da naplaćuje platformu ili da posreduje u transakciji. Organizator plaća nama, a restoran ima motiv da nas preporuči jer dobija praktičan alat. Nema garancije koliko će preporuka prerasti u plaćene događaje.

### 15.2. Fer pravila i trajanje korišćenja

- Jasno prikazati sadržaj paketa, krajnju cenu u valuti naplate, trajanje, ograničenja i uslove pre uplate.
- Predloženo trajanje: mogućnost pripreme/objave do 12 meseci pre proslave i pristup do 90 dana posle nje, uz izvoz i ranije brisanje. To je radni predlog proizvodne politike, ne zakonski propisan rok; album može imati drugačije trajanje.
- Ne naplaćivati dodatno normalne izmene gostiju, protokola, jezika ili ponovnu objavu. Promena datuma istog događaja ne zahteva novu uplatu u dogovorenom roku.
- Jasno definisati politiku otkazivanja, povraćaja, produženja, prelaska u arhivu i dostupnosti već uplaćenog događaja. Ako partner ode, organizator zadržava dogovoreno pravo pristupa.
- Pilot: predlog prva dva događaja besplatno po partnerskoj sali, uz jasno objašnjenje da se naredne aktivacije naplaćuju organizatorima, ne restoranu. Moguća dodatna pilot prava uz dogovor i evidenciju.
- U početku jedan paket; kasnije opcioni dodaci ako postoji stvaran trošak: QR album, video, štampani QR stalci, poseban dizajn ili konfiguracija, custom domen, automatizovane poruke. Ne monetizovati osnovnu saradnju restorana bez novog eksplicitnog dogovora.
- Pravnu formu, fiskalizaciju/račune, PDV, zaštitu potrošača, obradu plaćanja i povraćaje proveriti sa računovođom/pravnikom pre komercijalnog lansiranja. Izbor provajdera plaćanja ostaje otvoren.

### 15.3. Tržišna logika i računica za aktuelni model

Prihod dolazi od broja događaja koje organizatori zaista plate, ne od broja registrovanih restorana. Koristimo bottom-up formulu:

```text
Pogodni događaji = broj aktivnih partnerskih lokacija × pogodni događaji po lokaciji
Plaćeni događaji = pogodni događaji × stopa plaćene aktivacije
Ukupno plaćenih događaja = plaćeni događaji preko partnera + direktno plaćeni događaji bez partnera
Prihod = ukupno plaćenih događaja × prosečno ostvarena cena
```

Deduplicirati događaje koji su došli direktno, a kasnije povezani sa restoranom. Pogodan događaj je onaj za koji proizvod ima smisla, ne svaki rezervisan termin. Plaćena aktivacija ne uključuje besplatne pilot događaje. Organizator je platilac, a restoran izvor preporuke.

**Ilustracija sa 2.990 RSD po događaju** (bez popusta, povraćaja i korekcija; nije neto prihod posle poreza/naknada):

| Pretpostavka / rezultat | Jedan partner | Početni portfolio | Razvijen lokalni portfolio | Širi portfolio |
|---|---:|---:|---:|---:|
| Aktivne partnerske lokacije | 1 | 5 | 15 | 40 |
| Pogodni događaji godišnje po lokaciji | 30 | 30 | 40 | 50 |
| Plaćena aktivacija | 40% | 40% | 60% | 70% |
| Plaćeni događaji godišnje | 12 | 60 | 360 | 1.400 |
| Bruto naplaćeni iznos | 35.880 RSD | 179.400 RSD | 1.076.400 RSD | 4.186.000 RSD |

Stopa aktivacije, broj pogodnih događaja i cena su pretpostavke za proveru, ne prognoza. U ovoj ilustraciji nije dodat prihod direktnih događaja, jer nemamo podatke o tom kanalu. Besplatni događaji imaju trošak čak i ako ne donose prihod. U obračun stvarne marže uključiti naknade provajdera, povraćaje, poreze, hosting, poruke, vreme podrške, uvođenje partnera i održavanje.

### 15.4. Očuvana prethodna finansijska analiza — planski scenario u EUR

U prvom istraživanju postojao je drugačiji predlog: 29 € po događaju ili 249 € za 10 aktivacija (14,14% popusta, krediti validni 12 meseci), 49 € za Pro sa pozivnicama/RSVP-om i poseban iznos za ručni dizajn/pripremu. Restoran bi plaćao i mogao preprodati uslugu, npr. 59 € krajnja cena minus 29 € platformi = 30 € pre njegovih troškova i poreza.

**Taj B2B/reseller model više nije naš plan.** Očuvan je samo kao istorijska alternativa i izvor pretpostavki za procenu ekonomike. Ne uvodimo obaveznu naplatu restoranu, kredite ili njegovu maržu. Prethodni prosečni prihod 25 € poticao je iz pretpostavljene dominantne paketne prodaje (24,90 € po događaju); za ovaj direktni model predstavlja samo ilustrativnu plansku cenu, ne konverziju 2.990 RSD niti dokaz ostvarenog prihoda. Svi troškovi su procene, ne ponude dobavljača.

| Pretpostavka ili rezultat | Mali portfolio | Srednji portfolio | Širi portfolio |
|---|---:|---:|---:|
| Partnerske lokacije sa punom godinom aktivnosti | 5 | 15 | 40 |
| Pogodni događaji po lokaciji | 30 | 40 | 50 |
| Plaćena aktivacija | 40% | 60% | 70% |
| Plaćeni događaji | 60 | 360 | 1.400 |
| Planski ostvareni prihod po događaju | 25 € | 25 € | 25 € |
| Godišnji prihod | 1.500 € | 9.000 € | 35.000 € |
| Promenljivi trošak (6 €/događaj) | 360 € | 2.160 € | 8.400 € |
| Fiksni godišnji trošak | 1.800 € | 2.400 € | 4.800 € |
| Prodaja i onboarding (120 €/novi partner) | 600 € | 1.800 € | 4.800 € |
| Ostatak pre daljeg razvoja i poreza | −1.260 € | 2.640 € | 17.000 € |
| Vrednost održavanja | 3.600 € | 3.600 € | 3.600 € |
| Ostatak posle navedenog održavanja | −4.860 € | −960 € | 13.400 € |

Definicije i formule:

```text
N = V × E × A
V = broj aktivnih partnerskih lokacija
E = broj pogodnih događaja po lokaciji godišnje
A = stopa plaćene aktivacije
P = prosečno ostvaren prihod po događaju (u ovoj ilustraciji 25 EUR)
C = promenljivi trošak po događaju
F = fiksni godišnji trošak
O = jednokratni trošak onboardinga po novoj lokaciji
Vnew = broj novih lokacija u periodu
M = vrednost održavanja

C = 1 EUR + (15/60 h × 20 EUR/h) = 6 EUR
M = 12 meseci × 12 sati × 25 EUR/h = 3.600 EUR
Prihod = N × P
Ostatak = N × (P - C) - F - Vnew × O - M
```

Model pretpostavlja da su sve prikazane lokacije nove za obračun onboardinga i imaju punu godinu aktivnosti. Onboarding nije godišnji trošak iste lokacije. Dodatno održavanje ne uključuje već uračunatih 15 minuta podrške po događaju. Promenljivi trošak od 1 € za infrastrukturu/poruke nije garancija cene, niti pokriva neograničen album ili masovne poruke. Ne uključuje poreze/doprinose, početni razvoj, dodatni razvoj, deo administracije, trošak naplate, nenaplatu, odustajanje partnera, punu vikend dežurnu podršku ili besplatne događaje. Zato ovo nije neto profit niti prognoza prve kalendarske godine.

**Osetljivost na podršku (1.400 plaćenih događaja):**

| Vreme naše podrške po događaju | 15 min | 30 min | 60 min |
|---|---:|---:|---:|
| Promenljivi trošak po događaju | 6 € | 11 € | 21 € |
| Ostatak posle održavanja | 13.400 € | 6.400 € | −7.600 € |

Srednji portfolio sa 45 minuta podrške ima trošak 16 €/događaj i ostatak −960 € **pre** održavanja. U širokom portfoliju pad aktivacije na 40% daje 800 događaja i 2.000 € ostatka posle održavanja. Za srednji portfolio prag pokrića pri doprinosu 19 €/događaj je `ceil((2.400 + 1.800)/19) = 222` događaja pre održavanja, odnosno `ceil((2.400 + 1.800 + 3.600)/19) = 411` sa održavanjem.

Pouka nije da jurimo broj restorana ili prihod po svaku cenu, već da platforma bude dovoljno jednostavna za samostalno korišćenje. Svaki dodatni ručni posao po događaju smanjuje održivost. U aktuelnom modelu treba meriti i razliku između prihoda od stvarnih uplata i vremena utrošenog na sve događaje, uključujući besplatne.

### 15.5. Ulaganje i održivost

Prethodna gruba procena za ograničen proizvod, pilot i popravke: 250–400 sati razvoja, odnosno 6.250–10.000 € vrednosti sopstvenog rada pri 25 €/sat, uz približno 500–1.500 € početnog gotovinskog budžeta za operativne potrebe, materijale i stručne provere. Pri 20 sati nedeljno to je približno 13–20 nedelja. Ovo nije procena nakon implementacije niti garancija roka; generički model, višejezičnost, direktan tok bez partnera i produkcijska pouzdanost mogu povećati obim. AI može ubrzati izradu, ali ne uklanja QA, bezbednosne provere, dogovor sa restoranom ili održavanje.

Za prvi restoran i nekoliko događaja koristiti jednostavnu infrastrukturu sa malim fiksnim troškom, ručnu verifikaciju plaćanja i kontrolisan onboarding. Pre komercijalnog širenja napraviti stvarni budžet u RSD sa izabranim hostingom, storage-om, naplatom i računovodstvenim režimom. Meriti sate i novac odvojeno. Ako se proizvod ne pokaže profitabilnim, može ostati mali koristan alat uz održiv budžet, ali ne obećavati dugoročno besplatno održavanje neograničenog obima bez sredstava.

## 16. Tehnička arhitektura

### 16.1. High-level arhitektura

```mermaid
flowchart TD
    A[Platform Admin] --> API[ASP.NET Core API]
    B[Venue Portal] --> API
    C[Event Portal] --> API
    D[Guest Portal] --> PUB[Minimal public API]
    PUB --> API
    API --> DB[(Relational database)]
    API --> OS[(Object storage)]
    API --> JOB[Background jobs / email / exports]
    API --> PAY[Payment provider later]
```

Javni API je logički izdvojena površina istog backend-a, ne obavezan poseban servis. Četiri korisničke celine mogu biti jedna Angular aplikacija sa odvojenim layout-ima i lazy-loaded funkcionalnostima; po potrebi lagani javni frontend može se kasnije izdvojiti ako to donese merljivu korist. Jedna platforma, jedna baza za početak i jasno modelovane granice pristupa.

### 16.2. Predloženi stack

| Oblast | Predlog |
|---|---|
| Backend | .NET 10 / ASP.NET Core Web API |
| Data access | EF Core, migracije i transakcije |
| Database | PostgreSQL |
| Frontend | Angular + Angular Material, zajednički design system |
| Authentication | Sopstvena prijava bez lozinke: jednokratni kod i link na email, sesija u bazi i sesijski kolačić koji izdaje ASP.NET Core (16.8). Google prijava kasnije |
| Authorization | Resource-based policies i članstva na nivou organizacije i događaja |
| Storage | Object storage za slike, PDF i kasnije album; privatni bucket i kratkotrajni linkovi gde je potrebno; za pilot Cloudflare R2 (vidi 16.6) |
| Background processing | Jednostavni pozadinski poslovi (`BackgroundService`) za izvoz, obaveštenja, retention; durable queue tek prema potrebama |
| Tests | xUnit za unit/integration, Playwright za end-to-end tokove |
| Deployment | Jedan Docker image (API + Angular build), Docker Compose na jednom Hetzner VPS-u, Caddy za HTTPS, CI/CD preko GitHub Actions (vidi 16.6) |
| Observability | Strukturisani logovi bez osetljivih podataka, health checks, monitoring i alerting |

Hosting za pilot je izabran (16.6). Prijavu radi sama aplikacija, bez spoljnog servisa za identitet (16.8); korisnici, sesije i članstva u događajima i objektima čuvaju se u PostgreSQL-u. Frontend koristi Transloco za višejezičnost. Bez microservices-a, Kubernetes-a, zasebne baze za svakog partnera, enterprise message bus-a i native iOS/Android aplikacija u prvoj fazi.

### 16.3. Modularni monolit

Predložene funkcionalne granice:

| Modul | Odgovornost |
|---|---|
| Identity & Access | Korisnici, članstva, pozivi, autorizacija, bezbedne sesije |
| Venues | Partneri, lokacije, sale, šabloni i osoblje |
| Events | Životni ciklus, vlasništvo, povezivanje partnera, moduli i podešavanja |
| Guests | Osobe (bez grupa), kategorije, statusi i obroci; import/export kasnije |
| Seating | Kopije rasporeda, stolovi, dodele, kapacitet i verzije |
| Meals | Tipovi obroka, izbor, zbirni i radni izveštaji |
| Timeline & Information | Aktivnosti, lokacije, prilagodljive sekcije |
| Localization | Locale, prevodni katalozi i lokalizovani korisnički sadržaj |
| Publishing | Preview, javni snapshot, pristupni tokeni, QR i minimalna pretraga |
| Payments & Entitlements | Status uplate, pristup, pilot aktivacija, povraćaj i kasnije checkout |
| Invitations & RSVP | Pozivnice, odgovori i podsetnici (faza 2) |
| Media & Guestbook | Album, fajlovi, poruke, moderacija (faza 3) |
| Partners | Katalog preporuka i saradnici (faza 4) |
| Reporting & Audit | Operativni izvozi, osnovne metrike, audit promene |

Moduli predstavljaju jasne granice odgovornosti. Ne moraju svi biti zasebni .NET projekti. Kreirati samo ono što je potrebno u trenutnoj fazi. Izbegavati apstrakcije, generičke CRUD framework-e ili složeni event sourcing pre realne potrebe. Transakcije i jasni poslovni servisi su dovoljni za većinu MVP scenarija.

### 16.4. Organizacija repozitorijuma

```text
irovicstefan.github.io/
  event-platform-api/
    EventPlatform.slnx
    EventPlatform.Api/
    EventPlatform.Application/
    EventPlatform.Infrastructure/
  event-platform-web/
    docs/
  EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md
  AGENTS.md
  docker-compose.yml
```

`Api` vodi HTTP, `Application` domenske modele i pravila, a `Infrastructure` EF konfiguraciju, upite i migracije. Poslovni moduli su folderi unutar ovih projekata. `AGENTS.md` dokumentuje konvencije repozitorijuma.

### 16.5. API i obrada podataka

- REST API sa konzistentnim ugovorima, DTO modelima, validacijom, paginacijom, filterima i standardnim greškama (`ProblemDetails` sa stabilnim kodovima).
- Logički razdvojene API površine, npr. `/api/admin/...`, `/api/venues/{venueId}/...`, `/api/events/{eventId}/...` i `/api/public/events/{publicToken}/...`. Svaki ID se proverava prema članstvu i konkretnom resursu; sama putanja nije dokaz pristupa.
- Public endpoint za pretragu gosta prima samo podatke potrebne za pretragu i vraća minimalan rezultat. Ne slati kompletan guest array ni kroz statički bundle, ni kroz hidden polje ili inicijalni JSON.
- Optimistic concurrency (`version` / ETag ili ekvivalent) za izmene gostiju, stolova i predaju potvrde; jasna poruka pri konfliktu. Transakcije pri dodeli mesta i potvrdi verzije.
- Idempotency za import, objavu, payment webhook i druge akcije koje se mogu ponoviti zbog prekida veze; zaštita od duplikata i dvostruke aktivacije.
- Uvoz i izvozi sa ograničenjem veličine i validacijom formata. Za veće fajlove pozadinski zadatak, za male sinhroni tok kada je dovoljno brz.
- Migracije se kreiraju i primenjuju eksplicitno nakon pregleda. Produkcijska izmena baze zahteva backup i plan rollback-a.

### 16.6. Hosting i deployment — odluka za pilot

**Status:** usvojeno za pilot i prve komercijalne događaje (28.11.2026). Preispitati kada se ispune uslovi iz 16.6.7.

**Odluka:** zadržavamo .NET + Angular + PostgreSQL. Cela aplikacija radi kao jedan Docker image na jednom Hetzner VPS-u, uz Postgres u posebnom kontejneru na istoj mašini. Ne koristimo Firebase, Supabase niti skuplji managed PaaS u ovoj fazi.

#### 16.6.1. Obrazloženje

- **Opterećenje je malo.** Po 15.3, od 12 do 1.400 plaćenih događaja godišnje. Jedini vrh je dan proslave (stotinak do nekoliko stotina pretraga stola u kratkom periodu), što najmanji VPS lako podnosi. Cena hostinga zato nije faktor odluke; odlučuju brzina razvoja, pouzdanost i poznavanje stacka.
- **Poznat stack.** Razvoj već koristi .NET i Angular. Kod koji generiše AI mi pregledamo i održavamo, a to je najbrže u tehnologiji koju poznajemo.
- **Relacioni model.** Model iz poglavlja 17 (povezani entiteti, transakcije pri dodeli poslednjeg mesta, verzije, audit, zbirni izveštaji, izvoz) prirodno odgovara PostgreSQL-u.
- **Fiksan i nizak trošak**, bez iznenadnih računa zbog potrošnje.

#### 16.6.2. Razmotrene alternative

| Alternativa | Zašto nije izabrana |
|---|---|
| Firebase (Firestore + Cloud Functions) | Dokument baza bez JOIN-a; transakciona provera kapaciteta i zbirovi teški; prava zasnovana na članstvu u događaju/partneru se teško izražavaju i testiraju kroz security rules; javna pretraga gosta svejedno zahteva Cloud Functions (backend u drugom obliku); vezanost za jednog dobavljača |
| Supabase | Relaciona baza (Postgres), ali poslovna logika bi prešla u RLS politike i Edge funkcije (TypeScript/Deno) umesto u C#; besplatni projekat se pauzira posle 7 dana neaktivnosti, što je rizik za dan događaja; Pro plan ~25 $/mesec |
| Azure App Service + Azure Database for PostgreSQL | Tehnički odgovara, ali ~25–35 €/mesec bez potrebe za dodatnim mogućnostima |
| Render / Railway / Fly.io + Neon | Dobra opcija bez održavanja servera (~10–25 €/mesec); rezervni plan, isti Docker image (16.6.7) |

#### 16.6.3. Raspored servisa

```text
Hetzner VPS (jedna mašina, Docker Compose)
├── caddy   ← jedini javni servis (80/443), automatski HTTPS sertifikat, reverse proxy ka app
├── app     ← naš image: ASP.NET Core API + Angular build u wwwroot
└── db      ← zvanični postgres image, podaci na Docker volume-u
```

- **Jedan image za aplikaciju.** ASP.NET servira i API i Angular statičke fajlove. Jedan domen, cookie autentifikacija, bez CORS-a i posebnog frontend hostinga.
- **Postgres nije u image-u aplikacije.** Koristi zvanični image u posebnom kontejneru; deploy aplikacije ne restartuje bazu.
- **Podaci su na volume-u**, ne u kontejneru; brisanje ili ažuriranje kontejnera ne briše podatke.
- **Baza nije izložena internetu.** Nema mapiranja porta; pristup samo preko interne Docker mreže (`db:5432`).
- **Tajne** (lozinka baze, API ključevi) su u `.env` fajlu na serveru, van repozitorijuma.
- **Firewall** dozvoljava samo 22 (SSH, samo ključem), 80 i 443.
- **Cloudflare ispred servera (usvojeno 12.12.2026, radi se pri postavljanju).** Saobraćaj ide preko Cloudflare-a (DNS, WAF, zaštita od DDoS-a) i Cloudflare Tunnel-a: `cloudflared` je dodatni servis koji sam otvara izlaznu vezu, pa se javni 80/443 zatvaraju, a Caddy postaje interni reverse proxy. Tako se Cloudflare ne može zaobići direktnim pristupom IP adresi servera. Provere su u 18.4; primer ispod prikazuje osnovni raspored, bez Tunnel-a.

Skraćeni primer `docker-compose.yml`:

```yaml
services:
  caddy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    depends_on: [app]

  app:
    image: ghcr.io/<nalog>/event-platform:<verzija>
    environment:
      ConnectionStrings__Default: "Host=db;Database=events;Username=app;Password=${DB_PASSWORD}"
    depends_on:
      db: { condition: service_healthy }

  db:
    image: postgres:17
    environment:
      POSTGRES_DB: events
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s

volumes:
  pgdata:
  caddy_data:
```

#### 16.6.4. Prateći servisi

| Namena | Izbor za pilot | Trošak |
|---|---|---|
| Object storage (slike, PDF, backup baze) | Cloudflare R2, privatni bucket | Besplatno do 10 GB, bez naplate saobraćaja |
| Transakcioni mejlovi (kodovi za prijavu, kasnije obaveštenja) | Brevo (EU hosting podataka), Resend kao rezerva; u razvoju Mailpit u Docker Compose-u | Besplatno 300 mejlova dnevno, dovoljno za pilot uz dnevni budžet mejlova (18.4) |
| Container registry | GitHub Container Registry (ghcr.io) | Besplatno uz GitHub nalog |
| CI/CD | GitHub Actions | Besplatno u okviru limita |
| Monitoring dostupnosti | UptimeRobot ili sličan servis, provera `/health` | Besplatno |
| Domen | .rs domen | ~2.000 RSD/godišnje |

#### 16.6.5. Troškovi

Okvirne javne cene Hetzner Cloud-a za EU lokacije, novembar 2026, posle povećanja cena u junu 2026. Proveriti pre narudžbine.

| Stavka | Mesečno |
|---|---:|
| CX23 (2 vCPU, 4 GB RAM, 40 GB disk) | 5,49 € |
| IPv4 adresa | 0,50 € |
| Automatski backup servera (+20% na cenu servera) | ~1,10 € |
| **Ukupno server** | **~7 €** |

- **Godišnje:** ~85 € za server + ~2.000 RSD za domen, ukupno **~12.000 RSD**. To pokrivaju četiri plaćena događaja po 2.990 RSD.
- **Dostupnost:** CX23 je prema više izvora povremeno nedostupan za narudžbinu. Zamena je CX33 (4 vCPU, 8 GB), ~8,99 € sa IPv4, odnosno ~10,70 € mesečno sa backup-om (~15.000 RSD godišnje).
- **PDV** zavisi od statusa kupca (fizičko lice ili firma) i države; proveriti pri registraciji.
- Hetzner naplaćuje po satu do mesečnog maksimuma, pa se server može kratko probati i obrisati.
- 4 GB RAM-a je dovoljno za aplikaciju, Postgres i Caddy zajedno u ovoj fazi.

#### 16.6.6. Deploy, backup i oporavak

**Deploy:**

1. GitHub Actions pokreće testove, pravi image i šalje ga u ghcr.io sa oznakom verzije.
2. Na serveru: `docker compose pull app && docker compose up -d app`.
3. EF Core migracije se izvršavaju kao poseban korak pre restarta aplikacije, nakon pregleda i prethodnog backup-a.
4. Ne raditi deploy u danima zakazanih proslava (18.3).

**Backup (volume ne štiti od kvara diska ili greške u kodu):**

- Noćni `pg_dump` (cron na serveru), šifrovan i poslat u Cloudflare R2; čuvanje npr. 30 dana, u skladu sa retention pravilima iz 18.1.
- Hetzner backup cele mašine kao drugi nivo zaštite.
- Restore iz R2 isprobati na novom serveru pre prvog stvarnog događaja, a zatim periodično.

**Održavanje servera:** automatske bezbednosne zakrpe operativnog sistema (`unattended-upgrades`), periodično ažuriranje Docker image-a za Postgres i Caddy.

#### 16.6.7. Kada preispitati odluku

- Održavanje servera oduzima više vremena nego što vredi ušteda: prelazak na Render/Fly.io/Railway sa istim image-om.
- Potreban veći nivo pouzdanosti baze (point-in-time restore, replike) ili raste broj aktivnih događaja: baza prelazi na managed PostgreSQL (Neon, Hetzner managed ili Azure). Menja se samo connection string; `db` servis se uklanja iz compose fajla, kod ostaje isti.
- Opterećenje na dan događaja prelazi kapacitet jednog servera (nije očekivano u planiranom obimu): prvo veći VPS, tek zatim složenija arhitektura.

### 16.7. Aplikacije i URL struktura — dogovor

**Status:** usvojeno (29.11.2026). Prijava i liste dostupnih događaja i objekata povezane su sa API-jem. Ostali demo tokovi zamenjuju se kako se uvode odgovarajuće funkcionalnosti.

**Jedna aplikacija, jedan deployment.** Svi delovi su jedna Angular aplikacija sa odvojenim lazy delovima, iza istog ASP.NET Core servera i domena (16.6). Stranica za goste je zaseban, lagan deo bez portal shell-a i bez Angular Material-a; ako merenja pokažu da je i tako preteška za telefon, prelazi na serversku (Razor) stranicu, a URL ostaje isti.

#### 16.7.1. Delovi i URL-ovi

| Deo | URL | Ko | Prijava |
|---|---|---|---|
| Javni sajt proizvoda | `/`, `/pricing` (kasnije), `/privacy`, `/terms` | svi | ne |
| Nalog | `/login` (email, kod; link iz mejla `/login/verify`), `/invite/:token`; registracija je ista prijava, a lozinke nema (16.8) | svi | ne |
| Stranica za goste | `/e/:publicToken` | gosti | ne |
| Lična pozivnica i RSVP (faza 2) | `/i/:invitationToken` | jedno domaćinstvo | ne |
| Portal događaja | `/events/:eventId/...` | vlasnik, urednik, posmatrač | da |
| Portal objekta | `/venues/:venueId/...` | vlasnik, koordinator | da |
| Doček i kuhinja | `/s/:staffToken` | osoblje objekta na dan događaja | ne; link + PIN |
| Platform admin | `/admin/...` | tim platforme | da, aktivan nalog sa platformskom ulogom `Admin` |
| Profil | `/account` | svako prijavljen | da |

#### 16.7.2. Pravila

- **Gosti dobijaju javni token, ne interni ID događaja.** Token je nasumičan, kratak (pogodan za QR) i može se zameniti ako link procuri, bez promene događaja. Interni ID postoji samo u portalima, iza prijave.
- **Putanje su na engleskom i bez jezika u adresi.** Isti link radi za svakog gosta; jezik se bira na stranici i pamti lokalno (9.2).
- **Posle prijave korisnik odmah ulazi u svoj radni prostor.** Prijava i adresa `/` vode prijavljenog korisnika na poslednji korišćeni radni prostor (admin portal, objekat ili događaj), ako je i dalje dostupan, a inače na prvi po redu: admin, objekti, pa događaji po datumu. Korisnik bez članstva dolazi na profil, gde vidi objašnjenje da pristup dobija preko poziva. Prijavljen korisnik ne vidi javnu početnu stranicu ni međuekran za prijavu.
- **Sve stranice za prijavljene imaju isti izgled:** header i levu navigaciju. To važi za portale i za nalog (`/account`). Poseban izgled imaju samo javni sajt, prijava, stranica za goste i doček i kuhinja.
- **Jedna leva navigacija za ceo nalog (usvojeno 1.12.2026).** Svi delovi za prijavljene (admin portal, portali objekata i događaja i profil) dele isti shell i istu levu navigaciju, pa se meni ne menja pri prelasku između objekta, događaja i administracije. Navigacija ima sekcije uvek istim redom, a sekcija postoji samo ako nalog ima tu vrstu pristupa:
  - **Objekat** (vlasnik ili koordinator objekta): Pregled, Događaji, Tim, Sale, Osoblje, Profil objekta;
  - **Događaj** (član događaja): Pregled, Gosti, Raspored, Obroci, Program, Informacije, Izgled, Objava, Saradnici i podešavanja;
  - **Administracija** (platformski admin): Pregled, Objekti, Šabloni, Događaji, Korisnici, Plaćanja;
  - na dnu **Profil** (`/account`).

  Naslov sekcije nosi vrstu i naziv izabranog objekta, odnosno događaja; stavke prikazuju vrste, ne nazive, i bez podnaslova su. Sekcija se skuplja klikom i ostaje skupljena na tom uređaju, a sama se otvara kad korisnik pređe na njen objekat ili događaj. Sekcija trenutnog mesta prikazuje se i dok se članstva ne učitaju. Kasnije stavke događaja prate uključene module (14.2).
- **Header bira na šta sekcije pokazuju.** Desno u header-u stoji naziv mesta na kom je korisnik (objekat, događaj ili Administracija; na ostalim stranicama „Radni prostori“), a meni nudi sva mesta na kojima radi: objekte, događaje (prvo predstojeći, pa prošli) i administraciju. Izbor objekta otvara njegov pregled i od tada sekcija Objekat pokazuje na njega; isto važi za događaj. Pamti se poslednji objekat i poslednji događaj, pa sekcija koja nije trenutna vodi tamo gde je korisnik poslednji put radio. Kad mesta ima više od osam, meni ima polje za pretragu. Izbor vidi svaki nalog koji radi bar na jednom mestu; nema linka za povratak u levoj navigaciji ni tabele objekata ili događaja (`/venues` i `/events` vode na početnu stranu, kao i brisanje događaja). Platformski admin pregled svih događaja ima u admin portalu (`/admin/events`), bez privatnih podataka događaja. Vlasnik objekta kreira događaj iz portala objekta, a platformski admin iz admin portala uz izbor objekta. Navigacija samo sakriva; API i dalje proverava pristup svakom objektu i događaju.
- **Meni naloga i profil (usvojeno 11.12.2026, izmenjeno 12.12.2026).** Desno u header-u stoje dugmad za temu i jezik, pa inicijali prijavljenog naloga. Meni prikazuje ko je prijavljen (ime i email), Profil i Odjavu. Na telefonu (uži od 480px) tema i jezik prelaze u meni naloga (podmeniji), da bi izbor mesta zadržao prostor; na tabletu i računaru su u header-u, gde se brže menjaju. Stranice bez naloga i dalje imaju dugme za jezik (javni sajt, prijava, greške), a doček i kuhinja i dugme za temu. Profil prikazuje ko je prijavljen, „Gde radite“ (objekti, događaji i administracija, sa ulogom; iz tima objekta ili događaja može se izaći sa „Napusti tim“, osim kad je korisnik poslednji vlasnik), ime, podešavanja ovog uređaja (jezik i tema) i odjavu sa ovog i sa svih drugih uređaja.
- **Pozivi koriste jedan URL** (`/invite/:token`). Vlasnik objekta ili platformski admin poziva vlasnika događaja, vlasnik događaja poziva saradnike, a vlasnik objekta ili admin poziva tim objekta. Token je opoziv i vremenski ograničen (18.2). Poziv se šalje mejlom na adresu osobe i važi samo za nalog sa tom adresom (16.9).
- **Svi ekrani za upravljanje izgledaju isto (usvojeno 1.12.2026).** Svaki entitet ima listu i detalj. Lista je tabela sa pretragom, filterom statusa i glavnim dugmetom gore desno; klik na red otvara detalj. Detalj uvek ima isti redosled: zaglavlje sa nazivom i statusom, „Podaci“ (forma), zatim tabelarne sekcije, a na dnu opasne akcije (deaktivacija, brisanje).
- **Ljudima se svuda upravlja istom tabelom „Članovi“** (tim objekta, saradnici događaja, organizator događaja u portalu objekta i u admin portalu, tim objekta u admin portalu). Kolone su Član (ime i email), Uloga i Status, plus meni akcija. Poziv koji čeka je red u istoj tabeli, sa adresom na koju je poslat, statusom „Poziv čeka“, rokom važenja i imenom onoga ko ga je napravio, i akcijama „Pošalji ponovo“ i „Opozovi“. Zaglavlje ima dugme „Pozovi“ i broj zauzetih mesta (npr. 4 / 10). Dugme otvara isti dijalog svuda: email i uloga, pa „Pošalji pozivnicu“; posle slanja dijalog nudi i link te pozivnice za kopiranje (16.9). U timu objekta admin istim dijalogom odmah dodaje postojeći nalog. Tabela i dijalog su zajedničke komponente, prikazane u `/design-system`.
- **Doček i kuhinja ne koriste naloge, već link sa PIN-om.** Hostese i kuvari se menjaju, rade na zajedničkom tabletu ili telefonu i ne treba im lozinka. Koordinator u portalu objekta pravi poseban link za doček i za kuhinju; link važi samo za jedan događaj i jednu ulogu, ističe dan posle događaja, može se opozvati, a PIN se saopštava odvojeno od linka. Doček vidi samo imena i stolove; kuhinja samo obroke po stolovima i ukupno, bez imena i kontakata. Linkovi postoje tek posle aktivacije događaja (8.11). Vlasnik i koordinator objekta rade preko ličnog naloga.
- **URL-ovi portala prate API**: `/events/:eventId` ↔ `/api/events/{eventId}`, `/venues/:venueId` ↔ `/api/venues/{venueId}`, `/admin` ↔ `/api/admin`, gosti `/e/:publicToken` ↔ `/api/public/events/{publicToken}`, a osoblje `/s/:staffToken` ↔ `/api/staff/...` (posle PIN-a, kratkotrajna sesija za jedan događaj i ulogu).

#### 16.7.3. Prototip toka

```text
/  →  „Prijava“ → /login → email → kod iz mejla (ili link iz mejla) → / → početno mesto (admin | objekat | događaj | profil bez pristupa)
prva prijava → „Kako da vas zovemo?“ (ime i prezime) → početno mesto
/events → tabela → izbor reda → portal događaja
header: naziv trenutnog mesta → meni (objekti, događaji, administracija) → isto mesto u istoj levoj navigaciji
/ (već prijavljen) → početno mesto, bez javne stranice
/  →  „Pogledaj primer“ → /e/:publicToken (stranica za goste)
Portal objekta (vlasnik) ili /admin → kreiranje nacrta i poziv organizatoru mejlom (email odmah u formi ili kasnije)
mejl sa pozivom (ili isti link preko WhatsApp-a) → /invite/:token → prijava kodom na pozvanu adresu po potrebi (nalog nastaje pri prvoj prijavi) → „Prihvati poziv“ → portal događaja ili objekta
/admin/venues → novi objekat: naziv, grad, email vlasnika → postojeći nalog odmah postaje vlasnik, inače mu stiže poziv
Leva navigacija: sekcije Objekat, Događaj, Administracija (prema pristupu), na dnu Profil
Header: tema, jezik, meni naloga (inicijali): Profil, (na telefonu: Tema ▸, Jezik ▸), Odjavi se (→ /)

Raspored događaja (8.5):
/venues/:venueId/events → „Novi događaj“ → sale (jedina se bira sama; od više: jedna, više ili nijedna = „Izaberi kasnije“)
/venues/:venueId/events/:eventId → „Sale“ → „Dodaj salu“ | ⋮ „Ukloni iz događaja“ | sala → /venues/:venueId/events/:eventId/layouts/:layoutId
                     → kopija šeme te sale, novija šema sale, „ne koristimo“, „Vrati šemu sale“, „Ukloni iz događaja“
                     (admin isto: /admin/events/:eventId → /admin/events/:eventId/layouts/:layoutId)
/events/:eventId/seating → zbir preko svih sala → po sali mapa i spisak stolova → izbor stola → naziv za događaj, „ne koristimo“ (vlasnik i urednik), zatim objekat

Aktivacija (plaćanje) i dan proslave:
/venues/:venueId/events/:eventId → pre aktivacije samo osnovni podaci i brojevi, „Podseti organizatora“
/events/:eventId/publish → „Aktiviraj događaj“ (prototip: bez stvarne naplate)
/venues/:venueId/events/:eventId → raspored po stolovima, izvoz, „Napravi link“ za doček i kuhinju
/s/:staffToken → PIN → doček (pretraga gost → sto) ili kuhinja (obroci po stolovima i ukupno)
                     (pre aktivacije: „Događaj još nije aktiviran“)
```

### 16.8. Prijava i sesije — odluka (usvojeno 8.12.2026)

**Odluka.** Aplikacija sama radi prijavu, bez Auth0 i bez lozinki: korisnik unese email, dobije jednokratni kod i link na taj email i time se prijavi. Nalog nastaje pri prvoj uspešnoj prijavi, pa registracija i prijava su isti tok. Google prijava se dodaje kasnije, kroz istu sesiju i isti model naloga (tabela spoljnih prijava); ostali social login-i po potrebi. Auth0 se gasi u potpunosti.

**Zašto.** Organizatori i osoblje objekata uglavnom nisu tehnički korisnici i zaboravljaju lozinke; kod iz mejla im je lakši (isti obrazac koriste Slack, Notion, Linear, Substack). Bez lozinki nema čuvanja, resetovanja ni curenja lozinki. Sesiju je i do sada izdavao naš API, pa se menja samo ulaz u aplikaciju. Nema zavisnosti od spoljnog servisa ni troška kada broj korisnika poraste.

**Polazno stanje.** Aplikacija još nema stvarnih korisnika ni podataka: postojeća baza i migracije se brišu, modeli se prilagođavaju bez prenosa naloga, a početna migracija se pravi iznova.

**Status:** implementirano 8.12.2026 (faze 1–4 iz 19.1): nova početna migracija, API prijave sa mejlovima preko SMTP-a (Mailpit u razvoju), web stranice prijave, ime i odjava sa drugih uređaja u profilu. Auth0 je uklonjen iz koda i podešavanja. Za produkciju ostaju nalog kod servisa za mejlove, DNS zapisi domena (SPF, DKIM, DMARC) i Turnstile ključevi. Ojačano 12.12.2026 (18.4): potvrda prijave linkom dugmetom, apsolutni rok sesije, nova sesija pri svakoj prijavi, provera Turnstile domena i forme, klizni prozor za ograničenja po IP adresi i ograničena veličina zahteva.

**Tok prijave (`/login`):**

1. Korisnik unese email (uz Cloudflare Turnstile proveru) i dobije odgovor koji je uvek isti: „Ako je adresa ispravna, poslali smo kod.“ Odgovor ne otkriva da li nalog postoji.
2. Mejl na jeziku korisnika sadrži šestocifreni kod i link za prijavu. Kod služi kada je mejl otvoren na drugom uređaju, link kada je na istom.
3. Korisnik unese kod (polje prima i nalepljen kod) ili otvori link i potvrdi prijavu dugmetom „Prijavi se“. Samo otvaranje linka ne prijavljuje, jer zaštitni skeneri mejlova otvaraju linkove (neki izvršavaju i skripte stranice) i tako bi potrošili jednokratni link. Ako je na uređaju već prijavljen nalog, stranica kaže da ga prijava linkom zamenjuje (usvojeno 12.12.2026). „Pošalji ponovo“ je dostupno posle 60 sekundi, „Promeni adresu“ vraća na prvi korak. Ako je novi kod zatražen prerano (na primer, prvi je tražen na laptopu, a odmah zatim na telefonu), API vraća koliko još treba čekati (`Retry-After`), a stranica prelazi na unos koda i prikazuje odbrojavanje.
4. Posle uspešne provere server izdaje sesiju. Pri prvoj prijavi korisnik unosi ime i prezime („Kako da vas zovemo?“), koje se kasnije menja u profilu; email je identitet naloga.
5. Prijava vraća korisnika tamo odakle je krenuo (npr. na `/invite/:token`), inače na početno mesto (16.7.2).

**Kod i link:**

- Kod ima 6 cifara, važi 10 minuta i može se iskoristiti jednom; čuva se samo heš sa tajnim ključem servera, pa ni ukradena baza ne otkriva kod. Novi kod za istu adresu poništava prethodni.
- Link nosi nasumičan token od 256 bita (kao pozivi), čuva se samo njegov heš i važi isto kao kod; iskorišćen link ili kod poništava oba.
- Posle 5 pogrešnih unosa kod prestaje da važi. Posle 10 pogrešnih unosa za istu adresu u 24 sata adresa se zaključava na sat vremena, uz neutralnu poruku.

**Zaštita od zloupotrebe:**

| Rizik | Zaštita |
|---|---|
| Pogađanje koda | 5 pokušaja po kodu, 10 promašaja po adresi dnevno pa zaključavanje, kod važi 10 minuta |
| Masovno pravljenje naloga | Nalog nastaje tek posle potvrde koda, dakle tek kada osoba dokaže da poseduje adresu; zahtev za kod ne pravi nalog |
| Zatrpavanje nečijeg mejla kodovima | Najviše 3 koda u 15 minuta i 10 dnevno po adresi; ograničenje po IP adresi (20 zahteva u kliznom satu) |
| Botovi | Cloudflare Turnstile na zahtevu za kod (besplatan, bez slagalica i praćenja); u produkciji token važi samo za naš domen i formu prijave (`hostname`, `action`); u razvoju se može isključiti |
| Skeneri mejlova koji otvaraju linkove | Link otvara stranicu za potvrdu; prijava tek posle klika na „Prijavi se“ |
| Otkrivanje postojećih naloga | Isti odgovor i isto ponašanje za postojeću i nepostojeću adresu |
| Ukraden kolačić, deaktiviran nalog | Sesije se čuvaju u bazi i mogu se odmah poništiti; sesija ističe najkasnije 90 dana posle prijave; nova prijava u pregledaču poništava njegovu prethodnu sesiju |
| Preveliki zahtevi | API prima telo zahteva do 1 MB, preko toga odgovara sa 413; upload će imati sopstvena ograničenja (18.2) |

Ograničenja koriste ugrađeni ASP.NET Core rate limiting i brojače u bazi; vrednosti su u podešavanjima API-ja. Svaka prijava i neuspeh beleže se u evidenciju prijava (vreme, ishod, nalog ili adresa, IP), bez kodova i tokena, sa rokom čuvanja od 90 dana. Ishodi su: poslat kod, kod nije poslat (greška servisa za mejlove), prerano tražen kod, ograničenje broja kodova, pogrešan kod, zaključana adresa, neispravan ili iskorišćen link, ispravan kod za deaktiviran nalog i uspešna prijava.

**Sesija:**

- Ista za sve naloge: važi 30 dana od poslednjeg korišćenja i produžava se korišćenjem, ali najduže 90 dana od prijave, posle čega se korisnik ponovo prijavljuje kodom (usvojeno 12.12.2026). Za administraciju se planira dodatna, kratkotrajna provera passkey-em (18.4), bez skraćivanja obične sesije.
- Nova prijava u istom pregledaču poništava sesiju koju je on do tada imao, i kad je u pitanju drugi nalog, pa stari kolačić ne ostaje važeći.
- Kolačić `EventPlatform.Session` je HttpOnly, Secure (u produkciji) i SameSite=Lax i nosi samo referencu na sesiju u bazi; postojeća CSRF zaštita (antiforgery) ostaje.
- Sesija u bazi: nalog, vreme nastanka i poslednjeg korišćenja (beleži se najviše na nekoliko minuta), ističe i opoziv. Odjava poništava trenutnu sesiju, a u profilu postoji „Odjavi me sa svih drugih uređaja“ za uređaj na kome je korisnik ostao prijavljen; lista sesija se ne prikazuje (usvojeno 8.12.2026), jer jedno dugme pokriva taj slučaj. Deaktivacija naloga poništava sve njegove sesije.

**Nalozi i uloge:**

- Email je jedinstven (čuva se normalizovan, malim slovima). Admin ne menja email korisnika; promena sopstvenog emaila (potvrda kodom na novu adresu) dolazi kasnije.
- Prvi platformski admin određuje se podešavanjem API-ja (adresa koja pri prvoj prijavi dobija ulogu `Admin`); ostale admine dodeljuje admin u admin portalu, kao i do sada.
- Ko izgubi pristup svom emailu, gubi pristup nalogu; tada pomaže admin, ručnim postupkom.

**Mejlovi:** transakcioni servis (Brevo, Resend kao rezerva; 16.6.4) sa domenom podešenim za slanje (SPF, DKIM, DMARC), tekstualna i HTML verzija, naslov sa kodom radi lakšeg unosa. U razvoju mejlove hvata Mailpit u Docker Compose-u, pa se kod čita u pregledaču.

**Šta svesno nije deo prve verzije:** Google i ostali social login-i, promena emaila, drugi faktor za obične naloge (kod iz mejla je dokaz posedovanja adrese; administracija dobija proveru passkey-em, 18.4), lista zabranjenih privremenih email domena.

### 16.9. Pozivi mejlom — odluka (usvojeno 8.12.2026)

**Status:** usvojeno i implementirano 8.12.2026 (faze 1–3 iz 19.1).

**Odluka.** Poziv u tim objekta, za vlasnika događaja i za saradnike šalje se mejlom na adresu osobe koju pozivamo. Svaki poziv ima email primaoca i važi samo za nalog sa tom adresom. Poziv bez emaila („samo link“) više ne postoji. Link poziva i dalje može da se kopira i pošalje i preko WhatsApp-a ili Vibera, ali i tada važi samo za pozvanu adresu.

**Zašto.** Kopiranje linka i slanje preko aplikacija za poruke je dodatni korak za netehničke korisnike i lako se zaboravi. Pošto se prijavljujemo kodom iz mejla (16.8), email je ionako identitet naloga, pa je mejl prirodan kanal za poziv. Poziv vezan za adresu ne može da iskoristi neko kome je link prosleđen ili kome je procurio, a jedan tok (email + uloga) je jednostavniji od dva.

**Gde se šalje:**

| Mesto | Ko poziva | Napomena |
|---|---|---|
| Tim objekta (portal objekta, „Tim“) | vlasnik objekta | uloga `Owner` ili `Coordinator` |
| Tim objekta (admin portal) | admin | ako nalog sa tom adresom postoji, odmah postaje član i dobija obaveštenje mejlom; inače mu stiže poziv |
| Novi objekat (admin portal) | admin | forma traži naziv, grad i email vlasnika; postojeći nalog odmah postaje vlasnik, inače mu stiže poziv |
| Vlasnik događaja (portal objekta i admin portal) | vlasnik objekta ili admin | email organizatora može da se unese već u formi novog događaja ili kasnije, na stranici događaja |
| Saradnici događaja („Saradnici i podešavanja“) | vlasnik događaja | uloga `Owner`, `Editor` ili `Viewer` |

**Pravila:**

- Admin bez poziva dodaje samo članove tima objekta, kao i do sada. Vlasnik objekta i vlasnik događaja uvek šalju poziv, i kad nalog već postoji, jer prihvatanje poziva znači pristanak da osoba uđe u tim. Vlasnik događaja uvek postaje vlasnik preko poziva.
- Poziv prihvata samo prijavljen nalog čiji je email isti kao adresa poziva. Stranica poziva prikazuje skrivenu adresu (npr. `a•••@gmail.com`). Ako je osoba prijavljena drugom adresom, vidi objašnjenje i dugme za odjavu i prijavu pozvanom adresom.
- Osoba koja je već aktivan član ne može ponovo da se pozove (409). Novi poziv na istu adresu za isto mesto zamenjuje poziv koji čeka i ne zauzima novo mesto.
- „Pošalji ponovo“ pravi novi link i poništava stari, jer se čuva samo heš tokena. Rok važenja počinje ispočetka (14 dana).
- Link može da se kopira samo odmah posle slanja ili ponovnog slanja. Kasnije se ne može prikazati, jer se token ne čuva.
- Ako slanje mejla ne uspe, poziv ipak nastaje. Odgovor to kaže, a dijalog nudi kopiranje linka i „Pošalji ponovo“.
- Svako slanje, i ponovno, broji se u postojeću kvotu od 20 poziva dnevno po nalogu. Limit mesta (10 po objektu i po događaju) važi kao i do sada (19.1).
- Poziv ima vrstu: predaja događaja organizatoru (uvek uloga `Owner`), poziv u tim događaja ili poziv u tim objekta. Vrsta se čuva uz poziv, a baza proverava da vrsta, cilj (događaj ili objekat) i uloga odgovaraju jedna drugoj.
- Svoju ulogu niko ne menja sam: ulogu menja drugi vlasnik, i to proverava API, ne samo korisnički interfejs. Član može sam da napusti tim, u bilo kojoj ulozi, ali samo ako u timu ostaje bar još jedan aktivan vlasnik (usvojeno 9.12.2026). Tim napušta sa profila („Napusti tim“).
- Otvaranje i prihvatanje linka poziva ograničeno je po IP adresi (100 zahteva na sat), uz token od 256 bita i jednokratnu upotrebu.
- Novi objekat do prihvatanja poziva nema vlasnika. Tada objektom upravlja admin u admin portalu. Ako poziv istekne ili se opozove, admin šalje novi. Pravilo „objekat uvek ima bar jednog aktivnog vlasnika“ važi od prvog prihvaćenog poziva.

**Mejl poziva:**

- Šalje se preko istog servisa i podešavanja kao mejlovi za prijavu (16.8), u tekstualnoj i HTML verziji.
- Jezik je jezik pošiljaoca u trenutku slanja (`Accept-Language`), jer jezik primaoca još ne znamo.
- Sadrži ko poziva (ime), naziv objekta ili događaja, ulogu, dugme sa linkom i rok važenja. Pošiljalac ne može da doda svoj tekst, pa mejl ne može da se zloupotrebi za spam.
- Obaveštenje mejlom kad admin odmah doda postojeći nalog sadrži iste podatke i link na objekat, bez tokena.

**Šta svesno nije deo ove faze:** mejl pošiljaocu kad neko prihvati poziv, izbor jezika mejla u dijalogu, slanje mejlova gostima (pozivnice gostima su faza 2, 10.1, i dele se ručno).

## 17. Model podataka i poslovna pravila

### 17.1. Konceptualni model

```mermaid
erDiagram
    VENUE_ORGANIZATION ||--o{ VENUE_LOCATION : owns
    VENUE_LOCATION ||--o{ HALL : contains
    HALL ||--o{ HALL_LAYOUT_TEMPLATE : defines
    HALL_LAYOUT_TEMPLATE ||--o{ TEMPLATE_TABLE : contains
    VENUE_ORGANIZATION ||--o{ EVENT_VENUE_ACCESS : granted
    EVENT ||--o{ EVENT_VENUE_ACCESS : linked
    USER ||--o{ VENUE_MEMBERSHIP : has
    VENUE_ORGANIZATION ||--o{ VENUE_MEMBERSHIP : includes
    USER ||--o{ EVENT_MEMBERSHIP : has
    EVENT ||--o{ EVENT_MEMBERSHIP : includes
    EVENT ||--o{ EVENT_LAYOUT : has
    EVENT_LAYOUT ||--o{ EVENT_TABLE : contains
    EVENT ||--o{ GUEST_GROUP : has
    EVENT ||--o{ GUEST : has
    EVENT_TABLE ||--o{ TABLE_ASSIGNMENT : seats
    GUEST ||--o{ TABLE_ASSIGNMENT : assigned
    EVENT ||--o{ EVENT_MEAL_TYPE : offers
    EVENT_MEAL_TYPE o|--o{ GUEST : selected
    EVENT ||--o{ TIMELINE_ITEM : has
    EVENT ||--o{ EVENT_LOCATION : has
    EVENT ||--o{ EVENT_TRANSLATION : has
    EVENT ||--o{ SEATING_SNAPSHOT : versions
    EVENT ||--o{ PUBLICATION : publishes
    EVENT ||--o{ PAYMENT : receives
    EVENT ||--o{ EVENT_ENTITLEMENT : authorizes
```

Dijagram prikazuje konceptualne relacije, ne kompletnu fizičku šemu. U prvoj verziji nacrt je povezan sa partnerskim objektom, a organizator dobija članstvo prihvatanjem poziva. Jedan glavni aktivni layout u MVP-u, a struktura dopušta kasnije varijante. `TABLE_ASSIGNMENT` model može čuvati istoriju ili više varijanti, ali poslovno pravilo je najviše jedna aktivna dodela po gostu u istom rasporedu. Prevod aktivnosti/lokacija/sekcija nije prikazan radi čitljivosti.

### 17.2. Ključni entiteti

| Entitet | Namena / primer atributa |
|---|---|
| User | Nalog: jedinstven email (identitet), ime i prezime, preferirani locale, aktivnost, uloga `Admin`, poslednja prijava; autentifikacija odvojeno od domenskih uloga |
| LoginChallenge | Zahtev za prijavu (16.8): email, heš koda i heš tokena za link, ističe, broj pokušaja, iskorišćen |
| UserSession | Sesija (16.8): nalog, nastala, poslednje korišćenje, ističe, opozvana |
| ExternalLogin | Kasnije: spoljna prijava (npr. Google) vezana za nalog, provajder i njegov ID korisnika |
| AuthEvent | Evidencija prijava (16.8): vreme, ishod, nalog ili adresa, IP; čuva se 90 dana |
| VenueOrganization | Partnerski nalog, naziv, status verifikacije, logo, osnovna podešavanja |
| VenueMembership | User, partner, uloga, aktivnost i vreme nastanka |
| VenueLocation | Fizička adresa, kontakti, vremenska zona, informacije o parkingu. U MVP-u (jedna lokacija po objektu) adresa, kontakt, opis i dolazak/parking stoje na samom objektu, kao i grad; zasebna lokacija uvodi se sa drugom lokacijom |
| Hall | Sala objekta: naziv, nivo, pristupačnost, napomena i dimenzije mreže; jedna šema po sali u MVP-u |
| HallLayoutTemplate | Varijante šeme sale; u MVP-u nije potrebna, jer je šema deo sale |
| HallItem | Sto ili orijentir šeme: stabilni ID, vrsta, oznaka, oblik, položaj i veličina na mreži, najveći broj mesta i oznaka posebnog stola |
| Event | ID, proizvoljan naziv, opcioni type code, datum/vreme, timezone, lifecycle, default locale, enabled modules |
| EventMembership | Vlasnik/uređivač/čitalac i konkretna prava u jednom događaju, aktivnost i vreme nastanka |
| EventVenueAccess | Veza događaja sa partnerskim objektom i opseg prava. Operativni pristup zahteva aktivno pravo korišćenja događaja. |
| EventLayout | Kopija jedne sale za događaj (jedna po događaju i sali, sopstveni ID; usvojeno 12.12.2026): izvorna sala i verzija njene šeme u trenutku kopiranja (da se ponudi novija šema), vreme kopiranja, dimenzije mreže, verzija za proveru istovremenih izmena, meko brisanje pri uklanjanju sale iz događaja; kasnije potvrđene verzije |
| EventLayoutItem | Sto ili orijentir jedne kopije sale (pripada svom EventLayout-u): kopija stavke šeme (poreklo opciono, po njemu ponovno preuzimanje iste sale zadržava izbore organizatora), oznaka, položaj, najveći broj mesta, oznaka posebnog stola, oznaka „ne koristimo“ i naziv stola za događaj (do 60 znakova) |
| Guest | Događaj, ime (jedno polje, kako je uneto), kategorija (odrasli, dete, beba, angažovani), status dolaska, needsSeat, needsMeal, obrok i kratka napomena uz „ostalo“, napomena za objekat, privatna beleška, meko brisanje; bez grupe i kontakta (12.12.2026) |
| TableAssignment | Guest, EventLayout, EventTable, opciona istorija; ne mora biti numerisana stolica |
| EventMealType | Stabilan code, lokalizovani naziv, opcioni venue default, dostupnost, naplativost prema dogovoru |
| MealChoice | Izbor gosta (može biti polje Guest u MVP-u ili posebna tabela ako je potrebno više izbora) |
| TimelineItem | Redosled, start/end, naslov/opis, lokacija i vidljivost |
| EventLocation | Uloga lokacije, naziv/adresa, navigacioni link i opcione informacije |
| ContentSection | Proizvoljna sekcija, redosled, vidljivost i tip sadržaja |
| EventTranslation / ContentTranslation | Prevedeni korisnički sadržaj po locale-u, fallback na original |
| ThemeSettings | Boje, tema, fotografija, logo i osnovni vizuelni parametri |
| SeatingSnapshot | Potvrđena operativna verzija sa potrebnim podacima, brojem i vremenom |
| Publication / PublishedSnapshot | Odabrana gostujuća verzija, javne sekcije, referenca na seating verziju, status i vreme |
| AccessToken / Invitation | Opozivi, slučajni i vremenski ograničeni tokeni; hash za osetljive tokene. Poziv nosi vrstu (predaja događaja, tim događaja, tim objekta), email primaoca i važi samo za nalog sa tom adresom (16.9) |
| Payment | Transakcija/evidencija, iznos kao decimal/minor units, valuta, provider reference, status |
| EventEntitlement | Pravo pristupa i objave, trajanje, razlog plaćeno/pilot/drugo, istorija |
| AuditLog | Actor, akcija, scope, timestamp i bezbedan sažetak, bez kopiranja nepotrebnog PII-ja |
| Referral | Izvor preporuke i veza sa događajem; bez prodaje ili profilisanja gostiju |

Kasniji entiteti: `InvitationTemplate`, `RsvpResponse`, `Reminder`, `BudgetItem`, `ChecklistItem`, `MediaAsset`, `GuestbookEntry`, `CheckIn`, `Vendor`, `VendorCategory`, `VenueRecommendation`, `Offer`, `Reservation`. Ne praviti tabele za buduće module unapred ako nemaju stvarnu upotrebu; važno je da osnovni model ne blokira njihovo dodavanje.

### 17.3. Poslovna pravila i integritet

1. Događaj je izolovani resurs sa sopstvenim članstvom. Partnerstvo sa lokacijom ne daje pravo svim zaposlenima ili korisnicima na sve podatke; grant mora biti eksplicitan.
2. Sve dodele gostiju, stolova, menija i lokacija moraju pripadati istom događaju/rasporedu. Sprečiti cross-event reference na nivou aplikacije i baze gde je moguće.
3. Kopija šablona događaja nezavisna je od budućih izmena master šablona. Sačuvati poreklo ako korisno za audit, ali ne koristiti ga kao jedini izvor geometrije.
4. Broj dodeljenih aktivnih mesta ne sme premašiti potvrđeni kapacitet bez odobrene promene. Sprečiti race condition pri dve istovremene dodele poslednjeg mesta.
5. Broj osoba, stolica, obroka i naplativih obroka nisu ista metrika. Status dolaska, potreba za mestom i potreba za obrokom nezavisna su polja.
6. Duplikati imena su dozvoljeni; interne identifikatore nikada ne izvoditi iz imena, prezimena ili telefona.
7. Objavljena gostujuća verzija i potvrđena radna verzija se čuvaju kao kontrolisani snapshot/revizija; privatne beleške ne ulaze u javni snapshot.
8. Objava je moguća uz validno pravo korišćenja događaja; ponovna objava ne kreira novu uplatu. Provider webhook i manual aktivacija se bezbedno evidentiraju i ne dupliraju.
9. Lokalizovani nazivi nisu primarni ključevi statusa ili tipova. Locale i time zone su nezavisni; server timestamp čuvati jednoznačno, event lokalni datum/vreme prikazivati u njegovoj vremenskoj zoni.
10. Vrednosti poput vremena nastanka, aktivnosti i statusa postavlja aplikacija pri upisu; šema baze nema podrazumevane vrednosti koje bi mogle da se razlikuju od pravila u kodu (usvojeno 9.12.2026, uz novu početnu migraciju).
11. Brisanje i arhiviranje moraju poštovati ugovoreni retention i zakonske obaveze; soft delete nije sam po sebi trajno brisanje ličnih podataka. Backup-i imaju sopstveni rok isteka. Brisanje u aplikaciji je uvek logičko (soft delete): red ostaje u bazi kao zapis o tome ko je i kada obrisao, a trajno brisanje ličnih podataka je zaseban postupak po isteku roka čuvanja (AC-24).

## 18. Bezbednost, privatnost i pouzdanost

### 18.1. Privatnost i pravni kontekst

Imena, kontakti i prepoznatljive fotografije jesu lični podaci. Podaci koji otkrivaju zdravstveno stanje imaju poseban režim zaštite. Običan izbor vegetarijanskog menija ne znači automatski zdravstveni podatak; sadržaj napomene može promeniti tu procenu. Primena i odgovornosti zavise od stvarnog toka podataka i relevantnih propisa. Izvori: [Poverenik — prava građana](https://poverenik.rs/zastita-podataka/kako-da-ostvarite-svoja-prava/) i [obaveze rukovalaca](https://poverenik.rs/zastita-podataka/obaveze-rukovaoca/).

Pre produkcije definisati:

- Ko određuje svrhe obrade (organizator, restoran, platforma) i ko je obrađivač/rukovalac za konkretne svrhe; ne pretpostavljati jednu univerzalnu ulogu za sve tokove.
- Uslove korišćenja, politiku privatnosti, ugovor sa partnerima, podizvođače, svrhe, pravne osnove i rokove čuvanja. Gde je primenljivo, proveriti ugovor o obradi podataka i međunarodne prenose.
- Način informisanja gostiju i postupanja po zahtevima za pristup, ispravku, izvoz ili brisanje; relevantne kontakte i proceduru incidenta.
- Posebnu analizu za alergije, fotografije, video, maloletne goste i marketing. Ne prikupljati nepotrebne zdravstvene podatke, datume rođenja ili identifikacione dokumente. Ne objavljivati fotografije dece po automatizmu.
- Različite politike čuvanja guest liste, audit loga, plaćanja i medija. Rok od 90 dana posle događaja je samo predlog; zakonsko čuvanje računa ne znači zadržavanje cele guest liste.

Ovo su projektne preporuke, ne pravna procena konkretnog poslovanja.

### 18.2. Tehnička zaštita

- HTTPS, sigurni kolačići/sesije, zaštita od CSRF gde je primenljivo, pravilna CORS politika, validacija ulaza, output encoding, CSP i sanitizacija korisničkog sadržaja.
- Autentifikacija i resource-based authorization na svakom privatnom endpointu; ulogu nikad ne uzimati iz neproverenog klijentskog zahteva. Izolacija podataka i testovi protiv IDOR/BOLA propusta između događaja i partnera.
- Minimalna prava za platformske i venue administratore. Platformsku administraciju mogu da otvore aktivni nalozi sa lokalnom ulogom `Admin`; uloga se dodeljuje ručno, samo poznatim nalozima (u pilotu jedan), a prvi admin se određuje podešavanjem API-ja. Svi se prijavljuju kodom iz mejla (16.8); pristup vlasnika i timova je ograničen na sopstvene objekte i događaje, a nalog se blokira deaktivacijom (`is_active`), koja poništava i sve njegove sesije. Pokušaje prijave ograničava aplikacija (kod, adresa, IP, Turnstile; 16.8). Za administraciju se pre prvog stvarnog događaja uvodi dodatna provera passkey-em (18.4). Otvaranje i prihvatanje linkova poziva ograničeno je po IP adresi (16.9); aplikacija će ograničavati i pretragu gosta i unos PIN-a kada se ti tokovi povežu sa API-jem.
- Tokeni za pozive, RSVP i privatne linkove su dovoljno nasumični, vremenski ograničeni i opozivi. Javni ulazni QR ne sme odavati pristup administraciji ili personalizovanom RSVP-u. Ne upisivati tajne tokene u logove ili analytics.
- Javni lookup ne vraća spisak gostiju, posebne obroke, privatne napomene, kontakte ili listu kandidata. Rate limiting po događaju i odgovarajućim signalima, kontrola pokušaja i sprečavanje enumeracije; opcioni individualni kod/link za privatnije događaje. Kod neuspeha dati neutralnu poruku i uputiti na osoblje.
- Šifrovanje u transportu i pri skladištenju prema izabranim servisima, secrets van repozitorijuma, kontrola pristupa bazi/storage-u, rotacija ključeva i zakrpe zavisnosti.
- Linkovi za doček i kuhinju (`/s/:staffToken`): nasumičan token, važi za jedan događaj i jednu ulogu, ističe dan posle događaja i može se opozvati; PIN se saopštava odvojeno od linka i pokušaji su ograničeni (rate limiting po linku i adresi). Posle PIN-a server izdaje kratkotrajnu sesiju samo za tu ulogu; podaci se vraćaju samo dok je događaj aktiviran i samo polja potrebna ulozi.
- Ograničeni eksporti za restoran, doček i kuhinju; samo potrebna polja, autorizovani download, izvoz sa verzijom i bez formula injection-a. Osoblje odgovorno za bezbedno čuvanje i uništavanje lokalnih kopija.
- Privatni storage za medije i fajlove; proveriti ekstenziju, MIME, stvarni format, veličinu i zlonamerne sadržaje, koristiti generisane ključeve; kontrolisani linkovi za preuzimanje. Album kasnije zahteva moderaciju i zaštitu upload-a.
- Audit za promene pristupa, potvrde, objavu, plaćanja i administrativni pristup sadržaju. Logovi i error tracking ne smeju sadržati kompletne guest liste, medicinske beleške ili tajne.
- Plaćanja preko proverenog provajdera kada bude izabran; ne skladištiti brojeve platnih kartica. Verifikacija webhook potpisa, idempotency i provera iznosa/valute.

### 18.3. Pouzdanost na dan događaja

Najveći poslovni rizik nije da dizajn nema dovoljno efekata, nego da gost ne može da pronađe sto ili kuhinja koristi pogrešan spisak kada proslava počne.

- Hosting sa HTTPS-om, monitoring, automatski health check i upozorenje na greške. Proveriti pristup gostujućoj stranici na slabijem mobilnom internetu.
- Automatske backup kopije baze i storage-a prema dogovorenom obimu; redovno testirati restore, ne samo postojanje backup-a. Utvrditi realne RPO/RTO ciljeve sa izabranom infrastrukturom.
- Operativni PDF/CSV preuzeti pre proslave i čuvati lokalno; jasno označiti vreme i verziju. Rezervni spisak nije live/offline sync.
- Na ulazu postoji domaćin/osoblje koje pomaže onima bez telefona ili kada lookup ne uspe. QR nije jedini način dočeka.
- Promene pred događaj kontrolisane; jasno istaknuti razlike, obavestiti koordinatora i obnoviti izvoz. Incident runbook: ko je kontakt, kako se isključuje neispravna objava i koristi rezervni spisak.
- Izbegavati rizične deploy-e neposredno pre zakazanih proslava. Pratiti p95 latency, stopu grešaka, neuspešan lookup i opterećenje, bez beleženja punih imena gostiju u telemetriji.
- Definisati realno vreme podrške. Ne obećavati 24/7 dežurstvo bez organizacije i sredstava; pilot partner mora znati kako se postupa kada platforma nije dostupna.

### 18.4. Bezbednosno ojačanje — odluke (usvojeno 12.12.2026)

**Osnov.** Bezbednosni pregled specifikacije i koda prijave (12.12.2026). Sopstvena prijava kodom ostaje. U kodu su potvrđene postojeće kontrole: heš koda sa tajnim ključem (HMAC), zaključavanje reda pri proveri koda i linka (istovremeni zahtevi ne prolaze dvaput), zahtevi za istu adresu jedan za drugim, ograničenja iz 16.8, Turnstile na serveru (van razvoja obavezan, a kad Cloudflare nije dostupan, zahtev se odbija), sesije u bazi, `ForwardedHeaders` sa poznatim proxy-jima, trajni Data Protection ključevi, linkovi iz `PublicOrigin`, antiforgery na svim izmenama i `returnUrl` samo na stranice aplikacije.

**Urađeno 12.12.2026:**

- Prijava linkom traži potvrdu dugmetom „Prijavi se“ (16.8).
- Sesija ističe posle 30 dana nekorišćenja i najkasnije 90 dana posle prijave (`SessionIdleTimeout`, `SessionAbsoluteTimeout`).
- Nova prijava poništava prethodnu sesiju istog pregledača.
- Turnstile: van razvoja token važi samo ako je rešen na domenu iz `PublicOrigin` i za formu prijave (`action`); odbijen token se beleži u log.
- Ograničenja po IP adresi koriste klizni prozor od sat vremena (šest delova po 10 minuta), bez dvostrukog naleta na prelazu fiksnog prozora, i vraćaju stvarno vreme čekanja (`Retry-After`).
- API prima telo zahteva do 1 MB; odbijen zahtev dobija problem details sa 413.

**Dnevni budžet mejlova — kasnija faza, zajedno sa obaveštenjima.** Brevo besplatno šalje 300 mejlova dnevno, pa aplikacija dobija sopstveni budžet da kodovi za prijavu uvek stignu:

| Parametar | Početna vrednost |
|---|---:|
| Ukupno dnevno | 290 |
| Upozorenje administratoru | 200 |
| Rezerva za prijavu | poslednjih 50 |

- Brojač u PostgreSQL-u, ažuriran atomski, sa resetom usklađenim sa resetom kvote provajdera. Kad preostane 50, čekaju ili se odbijaju nekritična slanja (pozivi, obaveštenja), a kodovi za prijavu idu. Vrednosti su u podešavanjima API-ja.
- Ne slati kod koji je u međuvremenu istekao. Ne ponavljati slanje naslepo kad ishod nije poznat, niti preko drugog provajdera ako je prvi već primio poruku.
- Pratiti greške slanja, bounce i complaint događaje i potrošnju; kritično upozorenje šalje se i drugim kanalom, ne samo mejlom.
- Budžet štiti od troška i preopterećenja, ali ne i od nekoga ko namerno troši kvotu; za to ostaju ograničenja iz 16.8, Turnstile i praćenje.

**Administracija: dodatna provera passkey-em — pre prvog stvarnog događaja.**

- Obična sesija ostaje ista (30 i 90 dana). Admin portal i admin API traže dodatnu proveru passkey-em (WebAuthn, sa user verification), vezanu za konkretnu sesiju u bazi: važi 30 minuta od poslednjeg korišćenja, a najduže 2 sata. Kad istekne, korisnik ostaje prijavljen za objekte i događaje.
- Server na svakom admin zahtevu proverava ulogu i važeću proveru; opoziv sesije ili uklanjanje uloge odmah gasi pristup. Osetljive akcije (dodela uloge `Admin`) mogu tražiti svežu proveru.
- Dodavanje passkey-a i oporavak ne smeju biti mogući samo preko mejla; najmanje dva ključa po adminu i dokumentovan postupak za izgubljen uređaj.
- Dok passkey ne postoji, a server je javno dostupan, ispred `/admin` i `/api/admin` stoji Cloudflare Access sa MFA, kao dodatni sloj, ne kao zamena za proveru uloge u API-ju.

**Pri postavljanju servera (16.6):**

- Brevo nalog, autentifikacija domena (SPF, DKIM, DMARC) i test isporuke na Gmail i Outlook. Bez praćenja otvaranja i klikova u mejlovima za prijavu. SMTP 587 sa STARTTLS.
- Cloudflare DNS, WAF i Tunnel; zatvoreni javni 80, 443 i 5432 (i preko IPv6) i proveren direktan pristup IP adresi servera. `KnownProxies`/`KnownNetworks` pokrivaju ceo lanac Cloudflare → Caddy → aplikacija; `X-Forwarded-For` i `CF-Connecting-IP` iz drugih izvora se ne prihvataju. Cloudflare vidi saobraćaj, pa se vodi kao obrađivač u dokumentaciji privatnosti (18.1).
- Privatni i autentifikacioni odgovori se ne keširaju; `Referrer-Policy` i ostala bezbednosna zaglavlja podešavaju se u Caddy-ju; tokeni ne ulaze u logove Caddy-ja i Cloudflare-a.
- PostgreSQL: aplikacija radi sa korisnikom bez superuser i DDL prava, a migracije sa posebnim korisnikom.
- Kontejner aplikacije radi bez root-a, sa ograničenjem CPU-a, memorije i logova. Tajne su odvojene za razvoj i produkciju, a Data Protection ključevi su na trajnom volume-u.
- Dependabot i skeniranje image-a (Trivy); kasnije OWASP ZAP na posebnom testnom okruženju.

**Ostalo:**

- Zaključavanje adrese posle 10 pogrešnih kodova (16.8) može se zloupotrebiti da se nekome privremeno onemogući prijava. Zasad se prati kroz evidenciju prijava, a progresivno usporavanje uvodi se ako se zloupotreba pojavi.
- Pretraga gosta (8.9) i doček i kuhinja (16.7.2) dobijaju zahteve iz 18.2 i još: ime se poredi bez obzira na velika i mala slova, dijakritike i transliteraciju (Đorđe = Djordje = Dordje, Ćirić = Ciric) i redosled imena i prezimena; nema liste kandidata; ograničenja ne smeju da blokiraju goste na zajedničkom Wi-Fi-ju restorana (test sa iste IP adrese). Vrednosti ograničenja određuju se pre implementacije tih faza.
- Mali skup bezbednosnih integration testova (xUnit, Testcontainers, stvarni PostgreSQL): izolacija između korisnika, objekata i događaja, admin API, istovremena provera istog koda, ponovno korišćenje linka, opozvana sesija i lažno proxy zaglavlje. Uvodi se kao izuzetak od privremenog pravila „bez novih testova“ kada vlasnik projekta to odobri.

## 19. Implementacija, testiranje i kriterijumi prihvatanja

### 19.1. Predloženi redosled razvoja MVP-a

| Korak | Vertikalna celina | Očekivani rezultat |
|---|---|---|
| 1 | Foundation | Repo, CI/CD, baza, Identity, autorizacija, i18n i design system |
| 2 | Venues & Events | Vlasnik objekta ili platformski admin kreira nacrt za partnerski objekat. Organizator prihvata poziv i postaje vlasnik događaja. |
| 3 | Guests & Meals | Ručni unos, statusi, meniji, validacija i brojanje (bez grupa; import odložen, 12.12.2026) |
| 4 | Seating | Šema sale na mreži, kopija za događaj, dodela, tabela, mapa, kapacitet i konkurentne izmene |
| 5 | Timeline & Information | Protokol, lokacije, sekcije, teme i prevodi sadržaja |
| 6 | Publishing & Guest UI | Preview, QR, objava, ograničeni lookup, mobilni UI i fallback jezici |
| 7 | Venue Operations | Potvrda, snapshot, promene, PDF/Excel, pregled restorana i kuhinje |
| 8 | Entitlements & Admin | Pilot/plaćeno pravo, evidencija, objava, podrška i osnovne metrike |
| 9 | Hardening & Pilot | Security review, integration/E2E, backup/restore, mobilni test i stvarni događaj |

Pre nacrta događaja ide administracija naloga i objekata (ADM-01, ADM-05), redom:

1. **Korisnici** (`/admin/users/:id`): detalj naloga sa poslednjom prijavom i svim članstvima; aktivacija i deaktivacija; dodela i uklanjanje uloge `Admin`. Server ne dozvoljava da admin deaktivira sebe ili sebi ukloni ulogu i uvek ostavlja bar jednog aktivnog admina. Admin ne kreira naloge (nastaju registracijom ili pozivom), ne menja ime i email (ime unosi korisnik, email je identitet naloga) i ne briše naloge; deaktivacija važi od sledećeg zahteva.
2. **Objekti** (`/admin/venues/:id`): izmena naziva i grada, aktivacija i deaktivacija objekta (deaktiviran objekat se ne otvara u portalu, a podaci ostaju), brisanje objekta bez događaja i upravljanje članovima: dodavanje po emailu kao `Owner` ili `Coordinator` (postojeći nalog odmah, inače poziv, 16.9), promena uloge i uklanjanje (članstvo se deaktivira). Objekat uvek ima bar jednog aktivnog vlasnika (izuzetak je novi objekat koji čeka da vlasnik prihvati poziv, 16.9); dozvole su uloge, bez pojedinačnih prava u MVP-u.
3. **Audit log** promena pristupa (18.2) odložen je za kraj projekta.

Poziv iz prve isporuke koristi generičku tabelu poziva (za objekat ili događaj). Vlasnik objekta sam poziva vlasnike i koordinatore objekta (VEN-12, usvojeno 1.12.2026).

Pravila poziva organizatoru: nacrt kreira vlasnik objekta (koordinator samo vidi događaje) ili admin uz izbor aktivnog objekta. Link važi 14 dana i može se iskoristiti jednom; čuva se samo hash tokena, pa se link prikazuje samo pri kreiranju. Novi link odmah poništava prethodni, a link može i da se opozove. Poziv za vlasnika postoji samo dok događaj nema vlasnika; posle toga organizator sam poziva saradnike (EVT-03). Poziv se šalje mejlom organizatoru i prihvata ga samo nalog sa tom adresom (16.9). Članstvo u objektu ne daje ulogu u događaju.

Pravila saradnika (EVT-03, usvojeno 1.12.2026): saradnicima upravlja samo vlasnik događaja, u „Saradnici i podešavanja“ portala događaja. Vlasnik poziva mejlom, sa ulogom `Owner` (ista prava kao on), `Editor` ili `Viewer` (16.9). Link važi 14 dana i može se iskoristiti jednom; može da čeka više linkova istovremeno, a svaki može da se opozove. Vlasnik vidi članove (ime, email, uloga) i linkove koji čekaju, menja uloge i uklanja članove (članstvo se deaktivira). Događaj uvek ima bar jednog aktivnog vlasnika, a svoju ulogu vlasnik ne menja sam, nego drugi vlasnik. Prihvatanje nikad ne smanjuje postojeću ulogu. Vlasnik objekta i admin ne pozivaju saradnike: njihov poziv za vlasnika postoji samo dok događaj nema vlasnika, a deaktivacija objekta opoziva samo te pozive, ne i pozive saradnika. Stranica poziva saradniku navodi ko poziva i koju ulogu dobija.

Tim objekta (VEN-12, usvojeno 1.12.2026): vlasnik objekta u stavci „Tim“ poziva mejlom vlasnike i koordinatore, menja uloge i uklanja članove; koordinator tim ne vidi. Admin isto radi u admin portalu, a postojeći nalog dodaje odmah (16.9). Objekat uvek ima bar jednog aktivnog vlasnika, osim novog objekta koji čeka da vlasnik prihvati poziv (16.9), a svoju ulogu niko ne menja sam. Za deaktiviran objekat ne mogu se praviti pozivi, a pozivi koji čekaju se opozivaju.

Ograničenja timova (usvojeno 1.12.2026), da broj naloga, poslatih mejlova i poziva ne raste bez kontrole:

- Događaj ima najviše 10 mesta, objekat najviše 10. Mesto zauzima aktivan član ili poziv koji čeka; opozvan ili istekao poziv oslobađa mesto, pa se ne može napraviti neograničen broj linkova. Postojeći članovi preko limita ostaju, samo se ne mogu dodati novi.
- Jedan nalog može da napravi najviše 20 poziva u 24 sata, bez obzira na to za koji događaj ili objekat.
- Limiti važe i za admina. Vrednosti su u podešavanjima API-ja (`TeamLimits`), sa ugrađenim podrazumevanim vrednostima; kasnije mogu da se vežu za paket ili admin podešavanja.
- Kad je limit dostignut, API vraća `TEAM_LIMIT_REACHED` (409), odnosno `INVITATION_DAILY_LIMIT` (429); dugme „Pozovi“ je onemogućeno uz objašnjenje.

Sale i raspored pre gostiju (usvojeno 1.12.2026). Organizator pre unosa gostiju treba da vidi objekat i dostupne stolove, pa se šema sale radi pre koraka 3, u fazama koje se pojedinačno proveravaju:

1. **Profil objekta (VEN-01, osnovno):** adresa, kontakt, kratak opis, dolazak i parking; menja vlasnik objekta (stavka „Profil objekta“) i admin, a organizator ih vidi na stranici „Raspored sedenja“ svog događaja.
2. **Sale i šeme:** stavka „Sale i rasporedi“ u portalu objekta i sale u admin portalu: lista sala, detalj sale sa podacima, editorom na mreži i tabelom stolova.
3. **Raspored događaja:** izbor sala pri kreiranju događaja ili kasnije, kopija šeme svake sale, editor za objekat; mapa i „ne koristimo“ za organizatora.
4. Zatim gosti (P1-09) i raspoređivanje za stolove (P1-11), sa brojem gostiju po stolu i upozorenjem na prekoračenje maksimuma.

**Status:** faze 1–3 implementirane 11.12.2026. Raspored događaja radi u portalu objekta, u admin portalu i u portalu događaja:

- Sale se biraju u formi novog događaja (jedina sala sama, inače jedna, više ili nijedna, „Izaberi kasnije“) ili kasnije na stranici događaja, u sekciji „Sale“ („Dodaj salu“, „Ukloni iz događaja“ uz potvrdu). Više sala po događaju implementirano 12.12.2026 (migracija `EventHalls`). Vlasnik objekta i admin na stranici rasporeda jedne sale menjaju kopiju šeme, preuzimaju noviju šemu iste sale ili vraćaju kopiju na šemu sale (izbori organizatora ostaju u oba slučaja; vraćanje implementirano 12.12.2026) i uklanjaju salu iz događaja; koordinator raspored samo vidi.
- Organizator na stranici „Raspored sedenja“ vidi zbir preko svih sala i, po sali, mapu i spisak stolova; sa više sala sto se navodi sa salom („Terasa · 1“). Sto bira klikom ili tastaturom. Vlasnik i urednik događaja daju stolu naziv za događaj i označavaju „ne koristimo“; posmatrač samo gleda. Nekorišćen sto ostaje na mapi (isprekidan) i ne ulazi u zbir stolova i mesta.
- Uslov „dok nijedan gost nije raspoređen“ za ponovno preuzimanje, vraćanje na šemu sale i uklanjanje sale (8.5) važi od raspoređivanja gostiju (P1-11, 12.12.2026); objekat tada vidi zašto su te radnje isključene.

Ograničenja, kao kod timova: najviše 10 sala po objektu i 150 stavki (stolova i orijentira) po šemi, kao i po kopiji sale u događaju; vrednosti su u podešavanjima API-ja.

Gosti (P1-09) posle rasporeda događaja (usvojeno 12.12.2026), u fazama koje se pojedinačno proveravaju:

1. **Model i API:** gost (8.4, 17.2), spisak sa brojačima (8.5 „Važni brojači“), dodavanje, izmena, brisanje i masovne radnje (status, brisanje). Spisak vide svi članovi događaja, a menjaju ga vlasnici i urednici. Objekat i admin vide samo brojeve, nikad imena (8.2). Najviše 1.000 gostiju po događaju, u podešavanjima API-ja (`GuestLimits`). Urađeno 12.12.2026.
2. **Stranica „Gosti“** u portalu događaja: tabela sa pretragom, filterima i brojačima, dodavanje i izmena gosta, masovne radnje. Urađeno 12.12.2026: brojači iznad spiska (pozvani, očekuju se, još ne znamo, ne dolaze, angažovani, potrebna mesta), pretraga, filteri po statusu, kategoriji i obroku, dijalog gosta sa „Dodaj i unesi sledećeg“ (zadržava kategoriju i status, za brz unos porodice) i upozorenjem kad isto ime već postoji, kopiranje gosta, a za jednog ili više izabranih gostiju promena statusa i brisanje uz potvrdu. Spisak je uređen po imenu. Urednik radi isto što i vlasnik, a čitalac samo pregleda goste.
3. **Obroci, osnovno (P1-12):** obrok po gostu i zbir po tipu; opcije koje definiše restoran kasnije. Urađeno 12.12.2026: stranica „Obroci“ sa zbirom po meniju za goste koji dolaze (i koliko od toga još ne znamo), obrocima koji još nisu izabrani, obrocima angažovanih posebno (8.6) i spiskom obroka „Drugo“ sa napomenama; svaki red otvara spisak gostiju filtriran po tom obroku, gde se obrok menja i za više izabranih gostiju odjednom. Napomena o obroku je kratka, za kuhinju; alergije i medicinske dijete se ne beleže, nego dogovaraju direktno sa restoranom (8.6). Objekat i admin pre aktivacije dobijaju samo broj gostiju i mesta, bez zbira obroka (8.2).
4. **Raspoređivanje za stolove (P1-11)** i pravila „dok nijedan gost nije raspoređen“. Urađeno 12.12.2026:
   - Gost se raspoređuje za sto (ne za stolicu) iz spiska gostiju, za jednog ili više izabranih gostiju („Rasporedi za sto“, „Promeni sto“), ili sa stranice „Raspored sedenja“: izabrani sto prikazuje svoje goste i njihove obroke (sa brojem posebnih obroka), „Dodaj goste“ nudi goste bez stola, a „Premesti“ menja ili uklanja sto jednog gosta. Dijalog nudi stolove po salama sa slobodnim mestima; stolovi koje ne koristimo se ne nude.
   - Prekoračenje kapaciteta je dozvoljeno uz upozorenje: u dijalogu pre čuvanja, a na mapi i u spisku stolova kao „5/4“ u boji upozorenja i u legendi („Više gostiju nego mesta“). Duple dodele nema, jer gost ima jedan sto, a izbor novog stola ga premešta.
   - Gost koji ne dolazi nema sto: promena statusa u „Ne dolaze“ sklanja ga sa stola, a ne raspoređuje se. Beba bez sopstvenog mesta može biti za stolom, ali ne zauzima mesto.
   - Spisak gostiju ima kolonu „Sto“, brojač „Bez stola“ (mesta gostiju koji dolaze, a nemaju sto), filter po stolu (i iz linka `?seating=unseated`) i pretragu po stolu; stranica rasporeda vodi na goste bez stola.
   - Objekat po stolu vidi samo broj gostiju i zauzetih mesta, bez imena, jer po njima postavlja stolice i ne sme da spusti maksimum ispod toga. Sto sa gostima ne može da ukloni, pretvori u orijentir, označi da se ne koristi ni da mu smanji broj mesta ispod zauzetih (editor to ne dozvoljava, API vraća `TABLE_HAS_GUESTS`); pomeranje je uvek dozvoljeno. Salu sa raspoređenim gostima ne preuzima ponovo, ne vraća na šemu sale i ne uklanja (`EVENT_LAYOUT_HAS_GUESTS`). Sto koji se ne koristi ne prima goste (`TABLE_UNUSED`). Migracija `GuestTables`.

Import (P1-10) je odložen i zasad se ne radi.

Ojačanje prijave urađeno je 12.12.2026, posle faze 4 gostiju; odluke i ono što ostaje (dnevni budžet mejlova, passkey za administraciju, postavljanje servera) su u 18.4.

Sopstvena prijava pre faze 3 (usvojeno 8.12.2026). Pošto se baza ionako briše, prijava iz 16.8 radi se pre rasporeda događaja, u fazama koje se pojedinačno proveravaju:

1. **Model i baza:** nalog bez Auth0 identifikatora (email kao identitet), zahtevi za prijavu, sesije i evidencija prijava; postojeće migracije se brišu i pravi se nova početna migracija za ceo model; prvi admin iz podešavanja.
2. **API prijave:** zahtev za kod (Turnstile, ograničenja, isti odgovor), provera koda i linka, sesija u bazi, odjava i „odjavi me sa svih drugih uređaja“; slanje mejlova (Mailpit u razvoju, Resend ili Brevo u produkciji); uklanjanje Auth0 iz API-ja i podešavanja.
3. **Web:** stranica `/login` (email, kod, ponovno slanje, promena adrese), prijava linkom, „Kako da vas zovemo?“ pri prvoj prijavi, ime i „Odjavi me sa svih drugih uređaja“ u profilu; uklanjanje registracije i zaboravljene lozinke; povratak na poziv posle prijave.
4. **Dokumentacija i pokretanje:** README (Mailpit, Turnstile, podešavanja), arhitektura i provera celog toka od praznog sistema.

Pozivi mejlom pre faze 3 (usvojeno 8.12.2026). Pozivi iz 16.9 rade se pre rasporeda događaja, u fazama koje se pojedinačno proveravaju:

1. **API:** email primaoca na pozivu (obavezan, normalizovan), prihvatanje samo nalogom sa tom adresom, mejl poziva na jeziku pošiljaoca, slanje u timu objekta, pri pozivu za vlasnika događaja i pri pozivu saradnika, „Pošalji ponovo“, zamena poziva koji čeka za istu adresu i odbijanje postojećeg člana; nova migracija.
2. **Web:** zajednički dijalog „Pozovi“ sa emailom i ulogom, potvrda slanja i link za kopiranje; email organizatora u formi novog događaja i na stranici događaja; adresa i „Pošalji ponovo“ u redu poziva koji čeka; skrivena adresa i poruka za pogrešan nalog na stranici poziva.
3. **Admin:** novi objekat po emailu vlasnika (objekat bez vlasnika dok poziv čeka), dodavanje u tim objekta po emailu umesto izbora naloga, obaveštenje mejlom kad je nalog dodat odmah.

Brisanje, deaktivacija i pristup:

- Brisanje je uvek logičko: red ostaje u bazi sa vremenom brisanja i nalogom koji je brisao (`deleted_at_utc`, `deleted_by_user_id`) i više se nigde ne prikazuje. Nijedan red se ne briše fizički; strani ključevi to i ne dozvoljavaju. Uklanjanje člana deaktivira članstvo, a opoziv poziva ga označava kao opozvan.
- Naziv događaja menjaju vlasnik objekta i admin, i pre i posle prihvatanja poziva; posle prihvatanja ga menja i organizator (usvojeno 12.12.2026, da objekat i podrška mogu da isprave naziv i kad događaj vodi organizator). Datum se dogovara sa objektom, pa ga menjaju vlasnik objekta i admin, i pre i posle prihvatanja poziva; organizator ga vidi u podešavanjima događaja, ali ga ne menja (usvojeno 12.12.2026). O promeni datuma se ne šalje mejl: retko se menja, a objekat i organizator se o tome prethodno dogovore (usvojeno 12.12.2026). Organizator u podešavanjima događaja menja naziv i briše događaj (EVT-09; samo `Owner`). Događaj briše i vlasnik objekta, jer ga je on napravio, i pre i posle prihvatanja poziva (usvojeno 1.12.2026), kao i admin, radi podrške i čišćenja (ADM-09). Kad događaj ima organizatora, potvrda brisanja kaže da organizator i saradnici gube pristup. Brisanje događaja opoziva sve njegove pozive koji čekaju.
- Objekat briše samo admin i samo ako objekat nema događaja (npr. napravljen greškom). Objekat sa događajima se deaktivira.
- Deaktiviran objekat se ne otvara timu objekta. Linkovi za poziv organizatoru koji čekaju se opozivaju, jer tim više ne može sam da ih opozove; ponovna aktivacija ih ne vraća. Za događaj neaktivnog objekta ne može se napraviti novi link. Organizatori zadržavaju svoje događaje (6.2).
- Deaktiviran nalog nema pristup nigde; članstva ostaju i vraćaju se ponovnom aktivacijom. Obrisan objekat ili događaj ne daje pristup nikome.

Prva isporuka pokriva kreiranje nacrta, poziv i prihvatanje vlasništva. Sledeća uvodi ručnu potvrdu uplate za pilot i proveru pristupa timu objekta pre i posle aktivacije. Zatim proširiti tok do QR pretrage. Automatska naplata dolazi nakon razjašnjenja pravnog i operativnog procesa.

### 19.2. Kriterijumi prihvatanja / najvažniji E2E use cases

| ID | Scenario | Očekivani rezultat |
|---|---|---|
| AC-01 | Kreiranje venčanja i rođendana bez dodatnog razvoja | Isti Event model; različiti naslovi i šabloni; tip nije obavezan |
| AC-02 | Događaj bez rasporeda i obroka | Moduli isključeni, guest portal radi i ne prikazuje besmislene prazne sekcije |
| AC-03 | Vlasnik objekta ili platformski admin kreira nacrt i poziva organizatora | Vlasnik objekta može da kreira samo za svoj objekat. Organizator prihvatanjem poziva postaje vlasnik konkretnog događaja. |
| AC-04 | Korisnik bez odgovarajuće uloge pokuša da kreira događaj | API odbija zahtev. |
| AC-05 | Dva restorana i dva događaja imaju različite podatke | Pokušaj pristupa drugom partneru/događaju se odbija i na API-u, ne samo u UI-u |
| AC-06 | Izmena glavnog šablona sale | Postojeći događaj ne menja raspored automatski |
| AC-07 | Excel import sa dijakritikom, duplikatom i nevalidnim redom | Preview i razumljiv izveštaj; nema tihog gubitka/dupliranja ili pokretanja formula |
| AC-08 | Dvoje gostiju sa istim imenom | Obe osobe su validne; javni lookup ne otkriva drugu osobu, upućuje na bezbednu alternativu |
| AC-09 | Odrasli, dete sa stolicom i beba bez obroka | Brojači osoba, mesta, obroka i naplativih obroka dosledni |
| AC-10 | Standardni, vegetarijanski, veganski, drugi/nepoznat meni | Restoran vidi odgovarajući zbir i dozvoljene napomene; gost ne vidi podatke drugih |
| AC-11 | Dva korisnika istovremeno dodeljuju poslednje mesto | Kapacitet i integritet ostaju validni, konflikt se jasno prikazuje |
| AC-12 | Organizator šalje raspored, restoran ga potvrđuje, gost se naknadno premešta | Istorija i potvrđena verzija ostaju jasne; nova verzija zahteva kontrolisanu potvrdu/objavu |
| AC-13 | Gost otvara QR na telefonu bez naloga | Brza pretraga i rezultat stola; nema celog spiska u HTML-u, JS-u ili API odgovoru |
| AC-14 | Gost menja srpski/engleski jezik | Isti događaj i QR, lokalizovan UI, prevodi sadržaja ili jasno definisani fallback |
| AC-15 | Ćirilica/latinica, dijakritika i dva ista imena | Pretraga prema dokumentovanim pravilima, originalna imena očuvana |
| AC-16 | Događaj ili aktivnost prelaze ponoć | Tačan prikaz datuma/vremena u event timezone-u i locale-u |
| AC-17 | Organizator priprema događaj, a tim povezanog objekta ga otvara pre i posle aktivacije | Organizator može da priprema podatke i koristi privatni preview pre aktivacije. Tim objekta tada vidi osnovne podatke i brojeve. Potvrđena uplata ili pilot aktivacija otključava operativne podatke ovlašćenim članovima objekta i omogućava organizatoru da objavi stranicu. |
| AC-18 | Ponovljeni payment webhook ili ručna korekcija | Nema duple uplate/prava; postoji audit |
| AC-19 | Organizator ponovo objavljuje ili pomera datum | Nema druge naplate istog događaja u okviru pravila |
| AC-20 | Opozvan poziv/token, expired ili uklonjen partner | Pristup se odbija; dogovoreno pravo domaćina na svoj događaj ostaje |
| AC-21 | Prekid interneta na dan događaja | Restoran može koristiti unapred preuzet PDF/CSV, jasno označena poslednja verzija |
| AC-22 | Restore rezervne kopije | Oporavak testiran, pristup i izolacija ostaju ispravni |
| AC-23 | Neovlašćeni gost pokušava da preuzme privatni export ili enumeriše listu | Zahtevi odbijeni/ograničeni, nema curenja PII-ja |
| AC-24 | Uklanjanje događaja/istek retention roka | Javna objava deaktivirana, podaci obrađeni prema dokumentovanoj politici, backup ističe po svojoj politici |

Testovi se pišu uz feature, ne tek na kraju. Unit testovi za brojanje, kapacitet, lifecycle, prevode i pravila naplate; integration testovi za stvarnu bazu, autorizaciju, transakcije, importe i snapshot; Playwright za tokove svih portala i mobilni guest UI. Testirati i negativne scenarije, nepravilne zahteve i retry posle prekida mreže. Koristiti sintetičke podatke.

### 19.3. Definition of Done za svaku funkcionalnost

- Poslovno pravilo dokumentovano, scope jasan i generički za relevantne tipove događaja.
- Autorizacija i validacija implementirane na serveru; UI dozvole samo dodatna pomoć.
- Lokalizacija, accessibility, responsivnost, loading/empty/error stanja provereni.
- Unit/integration testovi prema riziku i E2E za ključni korisnički tok; nema regresije postojećih modula.
- Audit i monitoring gde je potrebno, bez osetljivih podataka u logovima.
- Izvoz, snapshot, retention i uticaj na restoranski pregled provereni gde je primenljivo.
- PR review, CI zelen, migracija i rollback plan ako je baza menjana; kratak update dokumentacije.

AI razvojni alati mogu pomoći u razradi user stories, implementaciji, code review-u, predlogu E2E use case-ova i generisanju Playwright testova. Prihvatiti samo pregledan, testiran kod sa jasnim poslovnim pravilima. Ne koristiti stvarne spiskove gostiju kao prompt podatke.

## 20. Pilot, širenje i merenje uspeha

### 20.1. Prvi restoran

Prvi korak je razgovor sa restoranom koji je već koristio prototip. Pokazati šta dobijaju bez ikakve naknade za restoran: ponovljivi šablon i jednostavan poziv organizatora, a čim organizator aktivira događaj i potvrđeni spisak, raspored, obroke za kuhinju, pretragu za doček i QR za goste (8.11). Dogovoriti ko je koordinator, ko priprema raspored, kada traže konačan broj gostiju i koje informacije kuhinja stvarno želi.

Ne tražiti od restorana obavezu da prodaje aplikaciju svakom klijentu. Dovoljno je da je preporuči kao praktičnu opciju uz demo link ili QR. Pripremiti jednu stranicu sa kratkim uputstvom i kontaktom, testni događaj sa sintetičkim podacima i rezervni spisak. Prva dva događaja mogu biti besplatni za organizatore uz dogovorenu evaluaciju; naredni organizatori znaju cenu unapred.

### 20.2. Organsko širenje

```mermaid
flowchart LR
    A[Prvi restoran] --> B[Preporuka organizatoru]
    B --> C[Uspešan događaj]
    C --> D[Gost ili prijatelj kreira novi događaj]
    D --> E[Drugi restoran vidi korist]
    E --> F[Novi besplatni partner]
    F --> B
```

1. Uvodimo prvi restoran i podešavamo njegovu salu, bez naplate.
2. Organizatori i gosti imaju dobro iskustvo, platformu preporučuju drugima.
3. Novi organizator može otvoriti događaj i izvan mreže partnera.
4. Uz njegovu preporuku kontaktira se novi restoran; ako želi, dobija svoj panel i šablon bez obavezne licence.
5. Restoran ubuduće sam preporučuje platformu svojim klijentima.

Sledeći kanali: organizatori događaja, fotografi, dekorateri, direktni organski upiti i jednostavan landing page sa demonstracijom. Bez obavezne plaćene akvizicije ili marketing automatizacije u početku. Referral pratiti po događaju, uz minimalno prikupljanje podataka. Ako prvi partner dobro radi, tek onda aktivno širiti prodaju.

### 20.3. Predloženi plan prvih 90 dana — validacija, ne obećan rok isporuke

| Period | Aktivnosti | Dokaz za nastavak |
|---|---|---|
| Dani 1–14 | Razgovor sa prvim partnerom, idealno do deset razgovora sa organizatorima/koordinatorima, najmanje tri prikaza stvarnog procesa; dogovor demo sale, cene za organizatore i datuma pilot događaja | Koordinator, primer anonimizovanog spiska, layout, dogovoren termin |
| Dani 15–35 | Mali end-to-end tok: događaj, import, šablon, stolovi, javni preview, potvrda i izvoz, sa osnovnom i18n podrškom | Koordinator i domaćin samostalno pripreme testni događaj; po potrebi uz postojeći prototip i asistirano podešavanje |
| Dani 36–65 | Kontrolisani pilot stvarnih događaja; test mobilnog pristupa, brojanja, potvrde i rezervnog izvoza; ispravke | Cilj pet završenih pilot događaja, tačan radni spisak, zabeležena podrška i problemi |
| Dani 66–90 | Test naplate organizatorima, proveravanje samostalnog korišćenja i drugog partnera kada je prirodno; prioritet sledeće funkcije | Cilj najmanje tri plaćena događaja kod nezavisnih organizatora; poželjno dve nezavisne partnerske lokacije kada je izvodljivo |

Prvobitni plan je predlagao dve pilot sale, pet stvarno završenih pilot događaja i tri plaćena ponavljanja kod najmanje dva kupca. Sada su kupci organizatori, ne sale: restoran se ponavlja kao izvor preporuke, a pojedinačni domaćin ne mora imati novu proslavu. Drugi partner je koristan dokaz skaliranja, ali nije uslov da prvi restoran započne korišćenje. Zimski termini i sezonalnost mogu pomeriti realne događaje. Ne tvrditi da je pilot uspešan samo zato što je prošlo 90 dana; odluke donositi posle stvarnih proslava, do otprilike deset završenih događaja.

### 20.4. Predložene metrike i ciljevi

| Metrika | Definicija / cilj za pilot |
|---|---|
| Aktivni partneri | Partneri sa stvarnim povezanim događajima, ne samo otvorenim nalogom |
| Plaćeni događaji | Jedinstveni događaji sa stvarnom uplatom, odvojeno od besplatnih/povraćenih |
| Referral conversion | Plaćeni događaji / identifikovani pogodni događaji kojima je platforma ponuđena (definisati kohortu i period) |
| Draft-to-paid conversion | Plaćeni / jedinstveni relevantni nacrti u uporedivoj kohorti; razlikovati nacrte za demo |
| Repeat venue adoption | Partner samostalno kreira/preporuči sledeći događaj, iako ne plaća |
| Vreme kreiranja događaja | Radni cilj <10 min iz gotovog šablona, bez unosa gostiju |
| Podrška po događaju | Radni cilj ≤15 min u proseku posle uhodavanja; meriti i besplatne događaje, posebno incidente |
| Ušteda administracije | Radni cilj ≥30 min u odnosu na uporediv raniji proces; izmeriti sa koordinatorom, ne obećati unapred |
| Tačnost operativnog izvoza | Nema nekonzistentnih brojanja, duplih dodela ili skrivenih neodobrenih promena |
| Guest lookup success | Odnos uspešnih pretraga i validnih pokušaja, uz jasno razdvajanje greške sistema i nedodeljenog gosta; bez nepotrebnog identifikovanja gosta |
| Pouzdanost | Greške/latencija tokom dana događaja, incidenti, korišćenje rezervnog spiska |
| Zadovoljstvo | Kratka povratna informacija domaćina i koordinatora, šta je bilo teško i šta bi koristili sledeći put |
| Ekonomika | Bruto naplate, povraćaji, fee, trošak infrastrukture, sati podrške i održavanja; gotovina odvojeno od vrednosti rada |

Ciljevi su hipoteze, ne potvrđene performanse. Prilikom razgovora tražiti da koordinator pokaže prethodni stvarni postupak (anonimizovan), gde prepisuje podatke, ko ih odobrava i šta se menja neposredno pred događaj. Ako nema interesa za plaćanje ili je podrška prevelika, prilagoditi obim, cenu i UX pre širenja. Ako postojeći korisnici najviše traže pozivnice/RSVP, podići prioritet tih modula. Ne uvoditi nove faze po kalendaru bez korisničke koristi.

## 21. Master backlog

Ovaj backlog je konsolidovana lista funkcionalnosti, namenjena planiranju i daljoj razradi u epics, user stories i acceptance criteria. Status checkbox-a označava da razvoj nije potvrđen kao završen; dogovoren pravac ne znači implementirano.

### Faza 1 — Core MVP (svi tipovi događaja)

- [ ] P1-01 — Identity, prijava kodom iz mejla (16.8), pozivi i resource-based permissions
- [ ] P1-02 — Platform Admin: partneri, lokacije, sale, šabloni, korisnici i događaji
- [ ] P1-03 — Multi-tenant izolacija + nezavisno članstvo događaja
- [ ] P1-04 — Generički Event, opcioni tip, proizvoljan naziv, datum/timezone
- [ ] P1-05 — Venue Portal: profil, pregled, osoblje, kreiranje i preporuka događaja
- [ ] P1-06 — Kreiranje nacrta za partnerski objekat, poziv i prihvatanje vlasništva
- [ ] P1-07 — Predefined Hall Layouts, nezavisna kopija, osnovni ručni stolovi
- [ ] P1-08 — Event Portal: dashboard, podešavanja, saradnici i moduli
- [ ] P1-09 — Guest Management, kategorije, pratnja kao gost, statusi, filteri i masovne akcije (bez grupa, 12.12.2026)
- [ ] P1-10 — Excel/CSV import, preview, validacija, upozorenja na duplikate i export — odloženo (12.12.2026)
- [ ] P1-11 — Seating Plan, dodela, premeštanje, kapacitet, mapa i lista
- [ ] P1-12 — Meal Management, standard/vegetarian/vegan/other, deca i napomene
- [ ] P1-13 — Odvojeni brojači osoba, mesta, obroka i naplativih obroka
- [ ] P1-14 — Event Timeline / protokol sa proizvoljnim aktivnostima
- [ ] P1-15 — Event Information: više lokacija, mapa/navigacija, parking, FAQ, kontakt
- [ ] P1-16 — Osnovne teme, naslovna fotografija, boje i branding
- [ ] P1-17 — Multilingual UI i prevodi sadržaja od početka, locale switch i fallback
- [ ] P1-18 — Guest Portal, mobile-first, privatni ili zajednički link i QR
- [ ] P1-19 — Bezbedna pretraga gosta/stola i prikaz mape, bez javnog spiska
- [ ] P1-20 — Preview, pravo objave, publikovanje/sakrivanje i stabilni URL
- [ ] P1-21 — Restaurant Confirmation, snapshot, verzija i naknadne izmene
- [ ] P1-22 — PDF/Excel/CSV radni izvozi za doček i kuhinju, rezervni spisak
- [ ] P1-23 — Evidencija uplata, besplatna pilot prava i jednokratna aktivacija
- [ ] P1-24 — Referral link, osnovne statistike i podrška
- [ ] P1-25 — Security, privacy, retention, audit, backup, monitoring, CI/CD
- [ ] P1-26 — Unit/Integration/E2E, accessibility i localization testovi
- [ ] P1-27 — Pilot sa prvim restoranom i stvarnim organizatorima

### Faza 2 — Pozivnice, RSVP i planiranje

- [ ] P2-01 — Digital Invitations i gotovi dizajnerski šabloni po tipu događaja
- [ ] P2-02 — Personalizovani guest/household linkovi, deljenje i kalendar
- [ ] P2-03 — RSVP pojedinačno i po domaćinstvu, pratnja, deca, meni
- [ ] P2-04 — Ručna potvrda i automatsko ažuriranje guest statusa
- [ ] P2-05 — Rokovi, podsetnici, obaveštenja i praćenje odgovora
- [ ] P2-06 — Event Dashboard i statistika potvrda
- [ ] P2-07 — Budžet, troškovi, avansi i checklist obaveza
- [ ] P2-08 — Advanced Seating Editor, različiti oblici stolova, geometrija i orijentiri
- [ ] P2-09 — Više layout varijanti, kontrolisane promene kapaciteta i opcione stolice
- [ ] P2-10 — Predlozi sedenja, detaljni diff i prošireni operativni izveštaji
- [ ] P2-11 — Automatizacija naplate/poruka prema validiranim potrebama i pravnim uslovima

### Faza 3 — Dodatna vrednost

- [ ] P3-01 — QR Photo Album, upload, moderacija, download i retention
- [ ] P3-02 — Video Messages
- [ ] P3-03 — Digital Guestbook
- [ ] P3-04 — Thank You Cards
- [ ] P3-05 — Music Requests
- [ ] P3-06 — Live Announcements
- [ ] P3-07 — Guest Check-in
- [ ] P3-08 — Accommodation i Transportation
- [ ] P3-09 — Dodatni jezici (i18n osnova je već MVP)
- [ ] P3-10 — Custom Domain i napredni branding
- [ ] P3-11 — QR stalci, oznake stolova i štampani materijali

### Faza 4 — Partneri i preporuke (po potrebi ranije)

- [ ] P4-01 — Kategorije i profili pružalaca usluga
- [ ] P4-02 — Preporuke restorana i nezavisne preporuke platforme
- [ ] P4-03 — Fotografije, kontakt, okvirne cene, filteri i favoriti
- [ ] P4-04 — Moderacija, ažuriranje i transparentna oznaka promocije
- [ ] P4-05 — Ocene i osnovni upiti, tek uz potrebne kontrole

### Faza 5 — Napredna platforma (opciono)

- [ ] P5-01 — Venue Discovery i pretraga prostora
- [ ] P5-02 — Availability Calendar, više sala i lokacija
- [ ] P5-03 — Reservations, Offers, Deposits & Payments
- [ ] P5-04 — Marketplace i Vendor Portal
- [ ] P5-05 — Agencije/profesionalni organizatori i napredna članstva
- [ ] P5-06 — Više sesija, sale, registracija i kompleksni event tokovi
- [ ] P5-07 — Integrations
- [ ] P5-08 — AI Assistant i asistirano planiranje uz odobrenje korisnika

## 22. Rizici i otvorene odluke

### 22.1. Rizici i odgovor

| Rizik | Predloženi odgovor |
|---|---|
| Restoran pohvali prototip, ali ga ne preporučuje | Dogovoriti konkretan jednostavan referral proces; meriti stvarne ponovljene preporuke |
| Organizatori rado isprobaju, ali ne plate | Testirati cenu i jasnu vrednost; uporediti sa postojećim jeftinim/besplatnim alatima; suziti ili prilagoditi paket ako treba |
| Svaka nova sala traži posebno programiranje | Konfiguracija i 1–3 šablona, jednostavna lista stolova, napredni editor kasnije |
| Previše ručnog unosa i podrške | Self-service, kvalitetan import, jasne validacije, kratka uputstva i obučeni koordinator |
| Gosti ne koriste QR ili nemaju telefon | Osoblje i štampani spisak; QR nije jedina mogućnost |
| Netačan broj gostiju, mesta ili obroka | Odvojeni brojači, potvrđeni snapshot, jasne promene, integration testovi |
| Prekid interneta ili usluge | Preuzeti PDF/CSV, backup/restore, incident runbook i realna podrška |
| Curenje guest liste ili posebnih napomena | Minimalni public API, autorizacija, rate limiting, ograničeni export, retention |
| Sezonalnost i malo događaja | Troškove držati niskim; validaciju vezati za završene događaje, ne rok |
| Odlazak partnera / promena lokacije | Event vlasništvo odvojeno, izvoz, eksplicitni grant, nastavak dogovorenog pristupa |
| Širenje scope-a i nepotrebna kompleksnost | Modularne faze, gate na pilot podacima, bez microservices-a i marketplace-a pre potrebe |
| i18n se svede na prevedene menije | Prevesti UI, korisnički sadržaj, greške, datume i izvoz; test fallback i pretrage |
| Troškovi albuma/poruka rastu | Ograničenja prostora, trajanja i broja poruka; transparentni opcioni dodaci |
| AI ubrza izradu, ali napravi propuste | Review, testovi, sintetički podaci, security QA, odgovornost za produkciju |

### 22.2. Odluke koje treba potvrditi pre ili tokom MVP-a

| Tema | Trenutni predlog | Zašto je otvoreno |
|---|---|---|
| Naziv brenda i domen | Neutralan naziv za sve događaje, ne samo wedding | Potrebna posebna odluka i provera dostupnosti/žiga |
| Početni jezici | `sr-Latn`, `en`, poželjno `sr-Cyrl`; ostali kasnije | Korisnik je tražio višejezičnost, nije definisao konačnu listu |
| Početna cena | 2.990 RSD / događaj, free preview | Validirati spremnost organizatora da plate, posebno za male događaje |
| Plaćanje i besplatan obim | Aktivacija pri objavi, ručna evidencija u pilotu | Definisati pravne uslove, checkout, šta ostaje besplatno, eventualne povraćaje |
| Politika za naredne restorane | Besplatan osnovni portal svima | Prvi restoran definitivno besplatan; detalji budućih dodatnih profesionalnih usluga nisu ugovoreni |
| Direktan događaj bez partnera | Odložen za kasnije. Prva verzija kreira nacrt za partnerski objekat. | Potvrditi UX i potreban obim editora pre uvođenja samostalnog kreiranja. |
| Potvrda i hitne izmene | Snapshot, kontrolisana izmena i ponovno potvrđivanje | Restoran treba da potvrdi stvarni radni proces i odgovornost |
| Privatnost gostujućeg prikaza | Zajednički QR uz minimalni lookup; lični kod/link po potrebi | Odrediti podrazumevani nivo privatnosti i postupanje kod istih imena |
| Retention | Do 12 meseci pre i 90 dana posle (predlog), izvoz i brisanje | Uskladiti svrhu, ugovor, pravne obaveze i medije |
| Meniji/alergije | Osnovne kategorije, minimalne operativne napomene | Poseban režim zdravstvenih podataka i dogovor kuhinje |
| Tehnički stack i hosting | .NET 10, Angular, PostgreSQL, Docker | Izabrati konkretne servise, auth, i18n i budžet |
| RPO/RTO i vreme podrške | Backup, restore i radni offline izvoz | Ciljeve uskladiti sa realnim resursima, posebno vikendom |
| Uvođenje partnera i layout editor | Platforma podešava prvih nekoliko šablona | Pilot određuje koliko self-service konfiguracije restoran treba |
| Dalje faze | RSVP i pozivnice kao verovatni sledeći prioritet | Zavisi od stvarnog korišćenja, ne od količine ideja |

Ne postoje blokade za početak izrade prototipa generičke platforme. Pre obrade stvarnih ličnih podataka i prve komercijalne uplate neophodno je završiti odgovarajuće bezbednosne, pravne i računovodstvene odluke. Dokument nema potvrđene prodajne podatke, intervjue sa nezavisnim klijentima ili konkretne ponude hostinga i naplate.

## 23. Izvori i ograničenja

### 23.1. Izvorni materijali i prethodni izveštaj

- [Postojeći statički sajt](https://irovicstefan.github.io/) — polazište za gostujući prikaz.
- [Prethodni poslovni plan i istraživanje (ChatGPT Space)](https://chatgpt.com/space/page_7f544942f03c819199f987bcb67a963f) — izvor analize tržišta i istorijskog finansijskog modela. Raniji model naplate restoranu zamenjen je odeljkom 15 ovog dokumenta.
- [Analiza postojećeg sajta](https://chatgpt.com/space/page_f54b92de31208191b5e252d230215300).
- [Srbija i region — izvori konkurencije](https://chatgpt.com/space/page_51581fe0edf48191b3fa2a21956f2953).
- [Globalno tržište — izvori konkurencije](https://chatgpt.com/space/page_543173c089a08191ad8ec550101b56ff).
- [RZS — kontekst tržišta](https://chatgpt.com/space/page_829c41809c308191a5a5c70ae0299724).
- [Prethodne finansijske pretpostavke i interaktivni kalkulator](https://chatgpt.com/space/page_d6534f40fb608191a97b5876b8abdc29) — istorijska EUR ilustracija, nije kalkulator direktnog RSD modela.
- [Privatnost i pravni kontekst](https://chatgpt.com/space/page_f7677f482974819196b09e78be7a85b4).

Space linkovi služe kao dodatna interna referenca i mogu zahtevati pristup nalogu/vlasništvo. Ovaj Markdown je samostalan i ne zahteva otvaranje tih linkova da bi se razumeo poslovni i tehnički plan. Nema priloženih eksternih slika ili obaveznih zasebnih fajlova; Mermaid dijagrami su tekstualni i prikazuju se u kompatibilnim Markdown čitačima.

### 23.2. Javni izvori

| Izvor | Link |
|---|---|
| Moj organizator — poslovna ponuda | https://mojorganizator.rs/pravna-lica |
| Moj Trenutak Business | https://www.mojtrenutak.rs/za-agencije/ |
| Plan Sjedenja | https://plansjedenja.com/ |
| Seatify | https://www.seatify.rs/ |
| Svatovi — cenovnik | https://www.svatovi.rs/cene |
| Weddinvite — cenovnik | https://weddinvite.app/cenovnik |
| Joy | https://withjoy.com/pricing/ |
| WedSites | https://wedsites.com/pricing/ |
| Wedflip Agency | https://wedflip.com/white-label-wedding-websites |
| Wedding Planning Assistant | https://planning.wedding/white-label |
| RSVPify | https://rsvpify.com/pricing/ |
| Perfect Venue | https://www.perfectvenue.com/pricing |
| RZS — zaključeni i razvedeni brakovi 2025. | https://publikacije.stat.gov.rs/G2026/HtmlL/G20261187.html |
| Poverenik — prava građana | https://poverenik.rs/zastita-podataka/kako-da-ostvarite-svoja-prava/ |
| Poverenik — obaveze rukovalaca | https://poverenik.rs/zastita-podataka/obaveze-rukovaoca/ |

**Ograničenja:** tržišne činjenice i javne cene preuzete su iz istraživanja od 28.11.2026. i nisu ponovo proveravane pri objedinjavanju. Nisu potvrđeni tržišni udeli, stvarne prodaje, godišnji broj relevantnih događaja u restoranima, spremnost organizatora na plaćanje ili kvalitet konkurencije. Svi scenariji prihoda, troškova, rokova i ciljeva predstavljaju procene i hipoteze. Tehnički model i početni jezici su predlozi, a ne implementiran sistem. Dokument treba održavati kako se budu potvrđivali zahtevi.

---

**Zaključak:** pravimo jednu generičku, višejezičnu web platformu za organizaciju događaja. Prvi restoran je besplatan partner; organizator plaća fer jednokratnu cenu, a gost bez naloga dobija samo korisne informacije. Od početka podržavamo bilo koju vrstu proslave i više restorana, ali razvoj držimo fokusiranim na goste, predefinisane stolove, obroke, protokol, saradnju sa restoranom i pouzdan QR prikaz. Pozivnice, RSVP, albumi i preporuke proširuju proizvod prema stvarnim potrebama korisnika. Uspeh nije broj funkcija, već da organizator i restoran žele ponovo da koriste i preporuče platformu bez naše stalne pomoći.
