# Noćni izveštaj, 12.12.2026

Ništa nije commit-ovano ni push-ovano. Sve izmene su u radnom stablu.

## Sažetak

**Urađeno (T1–T4e):**

- **T1:** tema i jezik su ponovo u header-u na tabletu i računaru; na telefonu su u meniju naloga.
- **T2:** izbor stola kod organizatora se poništava klikom van stola, Escape-om ili iz trake izbora.
- **T3:** datum menjaju samo objekat i admin; organizator menja samo naziv.
- **T4:** više sala po događaju (npr. oba sprata), od modela i migracije do svih portala, plana i dokumentacije.
- Build-ovi, testovi i prettier su zeleni; provera u pregledaču prolazi na 390 i 1280, u svetloj i tamnoj temi, tastaturom.

**Primenjena migracija:** `EventHalls` je primenjena na tvoju dev bazu `event_platform`. Postojeći raspored i 34 stavke su sačuvani. **Restartuj API (5249) pre rada**, jer stari proces ne poznaje novu šemu. Ako `ng serve` (4200) radi od ranije, i njega osveži.

**Šta prvo proveriti:**

1. Stranica događaja kod objekta, sekcija „Sale“: „Dodaj salu“, ⋮ „Ukloni iz događaja“, link na raspored jedne sale (`…/layouts/:layoutId`).
2. „Novi događaj“: višestruki izbor sala.
3. Organizator, „Raspored sedenja“ sa dve sale: zbir u zaglavlju i stolovi sa salom („Terasa · 1“).
4. Header na tabletu i računaru (T1) i podešavanja događaja kod organizatora, gde je datum samo za čitanje (T3).

**Otvorena pitanja:** oba su rešena posle izveštaja (vidi poslednji odeljak „Posle izveštaja“).

**Napomena:** `old-example/DataBobIQ-API` se u `git status` vidi kao izmenjen submodul od ranije; nisam ga dirao.

## T1 (00:30): tema i jezik nazad u header

**Status:** završeno.

**Šta je promenjeno**

- `app-header`: kad je korisnik prijavljen, dugmad za temu i jezik ponovo stoje u header-u, pre inicijala naloga, na tabletu i računaru.
- Na telefonu (uže od 480px, isti prelom koji header već koristi za skrivanje naziva) tema i jezik ostaju u meniju naloga, da bi izbor mesta („Administration“, naziv objekta ili događaja) zadržao prostor.
- Prelom se prati uživo (`BreakpointObserver`): kad se prozor suzi ili proširi, raspored se menja bez osvežavanja.
- `app-account-menu` ima novi ulaz `preferences`. Header ga uključuje samo na telefonu; tada meni prikazuje podmenije Tema i Jezik. Inače meni ima: ko je prijavljen, Profil, Odjava.
- Stranice bez naloga (prijava, javni sajt, osoblje) nisu menjane.
- Ažurirani su komentari u `app-header`, `account-menu`, `theme-menu` i `language-menu`, zatim `docs/ARCHITECTURE.md` i `docs/UI_ARCHITECTURE.md`. U planu je izmenjena tačka 16.7 („Meni naloga i profil“, sada „izmenjeno 12.12.2026“) i šema menija.

**Odluke**

- Za telefon je uzet prelom header-a od 480px, a ne prelom shell-a od 960px. Na tabletu ima dovoljno mesta, a tamo je brza promena teme i jezika i bila tražena.
- Na širinama od 480px do 768px dugme za jezik prikazuje samo ikonu (postojeće ponašanje), pa header ostaje uredan.

**Provera**

- `npm run build`: bez grešaka i upozorenja.
- `npm test`: 1/1.
- Prettier: čist. `dotnet build`: 0 upozorenja.
- Browser, na privremenom okruženju (`ep_verify`, API 5299, web 4300):
  - širine 390, 800 i 1280px, svetla i tamna tema:
    - na telefonu u header-u nema dugmadi za temu i jezik, a meni naloga ima Temu i Jezik (podmeni se otvara i tastaturom);
    - na širim ekranima su dugmad u header-u, a meni naloga ima samo Profil i Odjavu;
    - promena veličine prozora uživo menja raspored;
    - na 390px nema horizontalnog skrolovanja;
  - tastatura: redosled tema → jezik → nalog; Enter otvara meni, a Escape vraća fokus na dugme;
  - stranica za prijavu na 390px i dalje ima dugme za jezik.
- Prvi pokušaj provere fokusa je povremeno padao. Uzrok je bio test, koji je pritiskao Escape pre nego što je meni preuzeo fokus, a ne aplikacija; posle čekanja na fokus prolazi svaki put.
- Privremeno okruženje je očišćeno: procesi zaustavljeni, `ep_verify` obrisana, mejlovi `verify.test` obrisani, privremeni fajlovi uklonjeni.

**Napomena:** `git status` prikazuje `old-example/DataBobIQ-API` kao izmenjen submodul. To nije deo noćnog rada; nisam ga dirao.

**Otvorena pitanja:** nema.

## T2 (01:00): poništavanje izbora stola kod organizatora

**Status:** završeno.

**Šta je promenjeno**

- `app-hall-map` (režim `selectable`) ima novi izlaz `clear`, da se izbor poništava kao u editoru sale:
  - klik na prazan deo mape poništava izbor; isto važi za klik na orijentir (bina, bife), jer on nije sto;
  - Escape bilo gde u mapi poništava izbor, i na izabranom stolu i na drugom stolu; fokus ostaje gde je bio, pa Tab i Enter nastavljaju odatle;
  - bez izbora, klik i Escape ne rade ništa.
- Stranica „Raspored sedenja“ (`event-table-plan`): pored mape, izbor se poništava i u traci izbora, pritiskom na Escape ili na ×. Pošto traka tada nestaje, fokus se vraća na sto na mapi, umesto da se izgubi (do sada je × slao fokus na `body`).
- Design system („Mapa sale sa izabranim stolom“) se ponaša isto. Opis primera je dopunjen na oba jezika, a `docs/UI_ARCHITECTURE.md` opisuje `(clear)`.

**Odluke**

- Escape poništava izbor na bilo kom stolu u mapi, ne samo na izabranom: korisnik koji je Tab-om prešao na drugi sto očekuje da Escape radi i tamo.
- Logika je u `app-hall-map`, pa je svako ko koristi mapu dobija preko `(clear)`. Fokus iz trake vraća roditelj, jer traka pripada njemu.

**Provera**

- `npm run build`: bez grešaka i upozorenja.
- `npm test`: 1/1. Prettier: čist.
- Browser, na privremenom okruženju, kao organizator; 1280px svetla tema i 390px tamna tema:
  - klik bira sto;
  - klik na prazno polje i na binu poništava izbor;
  - klik na drugi sto menja izbor;
  - Enter bira sto, a Escape poništava izbor, i na izabranom i na drugom stolu, dok fokus ostaje na stolu;
  - Escape u traci i × poništavaju izbor i vraćaju fokus na sto;
  - Escape bez izbora ne radi ništa;
  - na 390px stranica se ne širi van ekrana;
  - nema grešaka na stranici.
- Design system (1280px, tamna tema): klik na prazno polje, Escape i × rade isto, a × vraća fokus na sto.
- Privremeno okruženje je očišćeno.

**Otvorena pitanja:** nema.

## T3 (01:30): organizator više ne menja datum događaja

**Status:** završeno.

**Šta je promenjeno**

- **API**
  - `PUT /api/events/{eventId}` (organizator, samo vlasnik) prima samo naziv (`EventNameRequest`). Datum iz starog klijenta se ignoriše.
  - Upis menja samo kolonu naziva, pa ne može da pregazi datum koji objekat menja u isto vreme.
  - `PUT /api/venues/{venueId}/events/{eventId}` i `PUT /api/admin/events/{eventId}` menjaju datum uvek. Naziv menjaju samo dok događaj nema vlasnika.
  - Posle prihvatanja, promena naziva vraća 409 `EVENT_HAS_OWNER` i ništa se ne menja. Isti naziv sa novim datumom prolazi, jer forma šalje oba.
  - Pomoćna funkcija `UpdateEventDetailsAsync` je uklonjena iz `EventWrites`, jer više nije zajednička. Komentari u servisima, interfejsima i kontrolerima su ažurirani.
- **Web, organizator** (Saradnici i podešavanja)
  - Vlasnik menja samo naziv.
  - Datum se prikazuje samo za čitanje, uz napomenu „Dogovoren sa objektom. Za promenu se obratite objektu.“
  - Saradnici koji nisu vlasnici vide istu napomenu.
  - Nekorišćeni tekstovi za izbor datuma su uklonjeni iz oba kataloga.
- **Web, objekat i admin** (stranica događaja)
  - Dugme „Izmeni“ je sada vidljivo i posle prihvatanja: vlasniku objekta, a ne koordinatoru, i adminu.
  - Posle prihvatanja dijalog ima onemogućeno polje za naziv sa napomenom „Naziv menja organizator.“ i uvod koji objašnjava da se ovde menja datum.
  - Tekst iznad podataka događaja sada kaže da se datum menja ovde.
- **Plan:** izmenjeni su 19.1 („Naziv nacrta menja…“, usvojeno 12.12.2026) i EVT-09 („Promena naziva…; datum menja objekat“).

**Odluke**

- Posle prihvatanja objekat i admin menjaju datum kroz isti dijalog, sa zaključanim nazivom, umesto kroz poseban dijalog samo za datum. Tako je manje novog koda, a ponašanje je jasno.
- Svi događaji danas pripadaju nekom objektu, pa organizator nigde ne menja datum. Ako jednom budu postojali događaji bez objekta, organizator će tamo morati da menja datum; to sada nisam uvodio.

**Provera**

- `dotnet build`: 0 upozorenja. `npm run build`: bez grešaka i upozorenja.
- `npm test`: 1/1. Prettier: čist.
- API skript na `ep_verify`:
  - objekat pre prihvatanja menja i naziv i datum;
  - organizator menja naziv, a datum ostaje isti; prazan naziv daje 400; urednik dobija 403;
  - objekat posle prihvatanja menja datum, a promena naziva daje 409 i ništa se ne menja;
  - datum u prošlosti daje 400; koordinator dobija 403;
  - admin posle prihvatanja menja datum, a promena naziva daje 409; admin menja nacrt bez ograničenja.
- Browser:
  - organizator na 1280px u svetloj i na 390px u tamnoj temi: nema polja za datum, datum i napomena se vide, promena naziva tastaturom (Enter) se čuva, stranica se ne širi van ekrana;
  - urednik vidi tekst samo za čitanje;
  - vlasnik objekta na 1280px i 390px i admin u tamnoj temi: dijalog posle prihvatanja ima zaključan naziv i objašnjenje, novi datum se čuva i odmah prikazuje;
  - koordinator nema dugme „Izmeni“;
  - kod nacrta bez organizatora naziv i dalje može da se menja;
  - organizator na srpskom vidi novi datum;
  - nema grešaka na stranicama.
- Privremeno okruženje je očišćeno.

**Otvorena pitanja**

- Da li organizator treba da dobije mejl kad objekat promeni datum posle prihvatanja? Sada samo vidi novi datum u aplikaciji.

## T4a (02:00): više sala po događaju (model, migracija, API)

**Status:** završeno.

**Šta je promenjeno**

- **Model**
  - `EventLayout` je sada jedna kopija po događaju i sali: ima svoj `Id`, a ostaju `EventId`, `HallId`, verzija, mreža i vreme kopiranja.
  - Kopija se briše logički (soft delete). Jedinstveni indeks (`event_id`, `hall_id`) važi samo za neobrisane kopije, pa uklonjena sala može ponovo da se doda.
  - `EventLayoutItem` sada pripada svojoj kopiji (`EventLayoutId`), a ne događaju.
- **Pravila**
  - Vlasnik objekta i admin dodaju i uklanjaju sale objekta. Događaj može da nema nijednu salu.
  - Uklanjanje sale briše kopiju i njene stolove; kasnije (P1-11) uklanjanje će biti odbijeno dok su gosti raspoređeni.
  - Za svaku salu posebno: čuvanje šeme, preuzimanje novije šeme (izbori organizatora za stolove koji ostaju se čuvaju) i ograničenje od 150 stavki.
  - Brave: prvo red događaja, pa sale po redosledu id-ja, da ne bi došlo do zastoja (deadlock).
- **API** (objekat `/api/venues/{v}/events/{e}`, admin `/api/admin/events/{e}`, isti oblici):
  - `GET …/layouts` vraća `EventLayouts { eventId, layouts, itemLimit }`, sale poređane po nazivu; prazna lista kad sala nema;
  - `POST …/layouts { hallId }` dodaje salu; ako je događaj već ima, vraća 409 `EVENT_LAYOUT_CHANGED`;
  - `PUT …/layouts/{id}` čuva šemu;
  - `POST …/layouts/{id}/retake { version }` preuzima noviju šemu;
  - `DELETE …/layouts/{id}` uklanja salu iz događaja;
  - `PUT …/tables/{t}/unused`;
  - organizator: `GET /api/events/{e}/layouts`, `PUT …/tables/{t}/unused` i `PUT …/tables/{t}/name`;
  - svaka izmena vraća sve sale događaja.
- **Događaj**
  - Kreiranje prima `hallIds`: nijednu, jednu ili više sala. Duplikati se računaju jednom. Jedina sala objekta se bira sama; sala drugog objekta vraća 400.
  - `VenueEvent.halls: EventHallSummary[]` (`layoutId`, `hallId`, `hallName`, stolovi i mesta u upotrebi) zamenjuje `layout`.
- **Uklonjeno:** stare rute `…/layout` i `…/layout/hall` („promena sale“). Sada se dodaje druga sala i uklanja stara.
- **Tekstovi:** poruka `EVENT_LAYOUT_CHANGED` je dopunjena na oba jezika. README pominje ograničenje po sali događaja.

**Migracija `EventHalls`**

- Napravljena sa `dotnet ef migrations add EventHalls -p event-platform-api/EventPlatform.Infrastructure -s event-platform-api/EventPlatform.Api`.
- Ručno dopunjena:
  - novi `id` se popunjava sa `gen_random_uuid()`, pa postaje obavezan, bez podrazumevane vrednosti;
  - stavke dobijaju id svoje kopije preko `event_id`;
  - `Down` vraća jednu salu po događaju (prvu dodatu) i briše ostale i uklonjene.
- Pre primene isprobana na kopiji tvoje dev baze (`pg_dump`, u istom kontejneru): gore, dole sa jednom uklonjenom salom, pa ponovo gore. Svih 34 stavke postojećeg rasporeda su ostale, sa izborima.
- **Primenjena na dev bazu `event_platform`** sa `dotnet ef database update -p event-platform-api/EventPlatform.Infrastructure -s event-platform-api/EventPlatform.Api`. Raspored i 34 stavke su sačuvani.
- **Tvoj API na 5249 treba restartovati**: stari proces ne poznaje novu šemu baze.

**Provera**

- `dotnet build`: 0 upozorenja.
- API skript na `ep_verify` (sve prolazi):
  - kreiranje sa 0, 1 (sama) i 2 sale, duplikati, sala drugog objekta, admin sa dve sale;
  - dodavanje, ponovno dodavanje (409), sala drugog objekta (404), bez sale (400);
  - koordinator: čita, a dodaje, čuva i uklanja sa 403;
  - organizator, urednik i posmatrač: čitanje svih sala, „ne koristimo“ i naziv stola; posmatrač dobija 403; sto drugog događaja 404;
  - isti broj stola u dve sale su dva različita stola;
  - zbir na stranici objekta ne računa nekorišćene stolove;
  - čuvanje jedne sale (zastarela verzija 409, kopija drugog događaja 404);
  - novija šema samo za izmenjenu salu; preuzimanje čuva naziv i „ne koristimo“ stolova koji ostaju;
  - uklanjanje sale, sto uklonjene sale 404, ponovno dodavanje daje novu, čistu kopiju;
  - admin rute; vlasnik objekta na admin ruti dobija 403;
  - obrisana sala: kopija je i dalje imenuje, a preuzimanje šeme vraća 404.
- Web `npm run build` i dalje prolazi, jer web ima svoje tipove. U radu, međutim, web je neusklađen sa API-jem do T4b i T4c: stari `…/layout` pozivi ne postoje, a `VenueEvent.layout` je sada `halls`.
- Privremeno okruženje (API 5299, `ep_verify`, test kopija `ep_migtest`, mejlovi, fajlovi) je očišćeno.

**Otvorena pitanja:** nema.

## T4b, T4c, T4d (02:10–02:25): više sala u web aplikaciji

Uradio sam ih u jednom prolazu, jer promena tipova (`VenueEvent.halls`, `EventLayouts`) dira sve tri celine i build je zelen tek kad su sve tri gotove. Ispod su odvojene po zadacima.

### T4b: stranice događaja (objekat i admin) i dijalog nacrta

- **Tipovi i klijenti:** `core/events/layout/event-layout.types.ts` prati novi API:
  - `EventLayouts`, `EventLayoutDetail` sa `id`, `EventHallSummary`;
  - `tableLabelIn(sala, oznaka)` daje „Terasa · 1“;
  - `EventLayoutClient` ima `list`, `halls`, `addHall`, `saveLayout`, `retake`, `remove`, `setTableUnused`.
  - `venues.api.ts`, `admin.api.ts` i `events.api.ts` koriste nove rute.
- **Dijalog nacrta:** „Sale“ je višestruki izbor (`mat-select multiple`); prazno polje pokazuje „Izaberi kasnije“. Ako objekat ima jednu salu, ona se bira sama, kao do sada.
- **Sekcija „Sale“** na stranici događaja kod objekta i admina:
  - jedan red `.ep-link-list-row` po sali: naziv, stolovi i mesta u upotrebi, link na raspored te sale;
  - ⋮ meni „Ukloni iz događaja“ sa potvrdom koja imenuje salu;
  - dugme „Dodaj salu“ otvara dijalog koji nudi samo sale koje događaj još nema; kad su sve dodate, dijalog to kaže.
- Posle uklanjanja fokus prelazi na „Dodaj salu“. Bez toga je padao na `body`, jer red sa ⋮ dugmetom nestaje. Ovo je otkrila provera tastaturom.

### T4c: raspored jedne sale

- Nove rute: `/venues/:venueId/events/:eventId/layouts/:layoutId` i `/admin/events/:eventId/layouts/:layoutId`. Stara `…/layout` ruta je uklonjena.
- Raspored sale (`app-event-layout-workspace` sa `layoutId`):
  - naslov stranice je naziv sale, sa spratom;
  - „Novija šema sale“ sa preuzimanjem;
  - editor kopije;
  - na dnu opasna radnja „Ukloni iz događaja“, koja vraća na stranicu događaja;
  - ako je sala u međuvremenu uklonjena ili id ne postoji, stranica prikazuje prazno stanje „Ova sala više nije u događaju“, sa povratkom.
- Izbor i promena sale su uklonjeni. Tekstovi `eventLayout` su prepisani na oba jezika.

### T4d: „Raspored sedenja“ kod organizatora

- Jedna sekcija `app-event-table-plan` po sali. Id naslova je jedinstven po sali, pa `aria-labelledby` ostaje ispravan.
- Sa dve ili više sala:
  - zaglavlje stranice prikazuje zbir: „Sale: 2 · stolovi u upotrebi: 4 od 5 · mesta: do 36“;
  - stolovi se svuda imenuju sa salom (novi ulaz `hallInNames`): aria oznake, meni, naslov dijaloga za naziv i obaveštenja („Terasa · 1“).
- Bez sala ostaje prazno stanje „Objekat još nije pripremio raspored stolova“, sa tekstom „Kad objekat doda sale vašeg događaja…“.
- `EventTableNameDialogComponent` dobija `label` (sa salom) i vraća `EventLayouts`.
- Design system nije menjan: nema novog obrasca, a `.ep-link-list` sa ⋮ menijem već postoji. U dokumentaciji (`UI_ARCHITECTURE.md`, `ARCHITECTURE.md`) su ažurirani ulazi i tokovi.

### Provera

- `npm run build` bez grešaka i upozorenja; testovi 1/1; prettier čist; `dotnet build` 0 upozorenja.
- Playwright na privremenom okruženju (API 5299, `ep_verify`, ng serve 4300): **ALL PASSED** (sve provere):
  - dijalog nacrta: tri sale, višestruki izbor tastaturom i mišem, događaj napravljen sa dve sale;
  - stranica objekta na 1280 svetla i 390 tamna:
    - dodavanje sale, a dijalog ne nudi već dodatu;
    - uklanjanje tastaturom kroz ⋮ meni, potvrda imenuje salu, fokus ostaje na „Dodaj salu“;
    - bez horizontalnog preliva;
  - raspored jedne sale (1280 tamna, 390 svetla): url po sali, ponuda novije šeme i preuzimanje, uklanjanje vraća na događaj, prazno stanje za uklonjenu i nepostojeću salu;
  - admin: dve sale i raspored jedne;
  - organizator na 1280 svetla i 390 tamna:
    - dva plana i zbir u zaglavlju;
    - „ne koristimo“ tastaturom, uz obaveštenje „Terasa · 1“ i ažuriran zbir;
    - naslov dijaloga „Naziv stola Terasa · 2“;
  - posmatrač vidi obe sale;
  - događaj bez sala prikazuje prazno stanje bez zbira;
  - nema grešaka u konzoli ni neočekivanih neuspelih zahteva.
- Snimke sam pregledao (dijalog, sekcija sala 390 tamna, organizator 390 tamna).
- Privremeno okruženje radi i dalje, zbog celog obilaska u T4e; tamo se čisti.

**Otvorena pitanja:**

- Organizator vidi sale onim redom kojim ih vraća API, po nazivu. Ako želiš ručni redosled (npr. prizemlje pre sprata), to je posebna izmena modela.

## T4e (02:25–02:40): plan, dokumentacija, ceo obilazak

**Plan** (`EVENT_PLATFORM_PRODUCT_AND_BUSINESS_PLAN.md`, na srpskom):

- VEN-04: događaju se dodeljuje jedna ili više sala.
- 8.5 „Raspored događaja“ (više sala usvojeno 12.12.2026):
  - dodavanje i uklanjanje sala; „promena sale“ više ne postoji;
  - kopija po sali, sa svojom verzijom i ograničenjem;
  - sto se navodi sa salom.
- U tabeli uloga je novi red „Dodati salu objekta događaju i ukloniti je“: objekat i admin da, organizator ne.
- „Rad organizatora“: zbir preko svih sala.
- 16.7 tokovi: sekcija „Sale“, rute `…/layouts/:layoutId`, „Raspored sedenja“ po sali.
- 17.2: `EventLayout` je kopija jedne sale (sopstveni ID, meko brisanje); `EventLayoutItem` pripada svom `EventLayout`-u.
- 19.1: faza 3 i status (više sala implementirano 12.12.2026, migracija `EventHalls`); uslov P1-11 sada važi za uklanjanje sale; ograničenje od 150 stavki važi i po kopiji sale.

**Dokumentacija:** web `ARCHITECTURE.md` i `UI_ARCHITECTURE.md` su ažurirani u T4b–T4d. README je usklađen još u T4a.

**Ceo obilazak** na privremenom okruženju (API 5299, `ep_verify`, ng serve 4300):

| Skript | Pokriva | Rezultat |
|---|---|---|
| `ui-header.mjs` | T1: 390, 800 i 1280, svetla i tamna, tastatura | ALL PASSED, 3 puta zaredom |
| `ui-clear.mjs` | T2: organizator i design system | ALL PASSED |
| `ui-date.mjs` | T3: datum i naziv po ulogama | ALL PASSED |
| `ui-halls.mjs` | T4: 390 i 1280, svetla i tamna, tastatura | ALL PASSED |

- Header je u prva dva prolaza pao na proveri fokusa. Uzrok je trka u testu, ne greška u aplikaciji: Escape je pritisnut pre nego što se meni zatvorio, odnosno pre nego što je preuzeo fokus (isto kao u T1). Kad test sačeka meni, prolazi stabilno.
- Svi skriptovi su usklađeni sa više sala i rade sa novim API-jem.

**Čišćenje:** moji procesi na 5299 i 4300 su zaustavljeni, `ep_verify` obrisana, test mejlovi (`*@verify.test`) obrisani iz Mailpit-a, privremeni fajlovi i snimci uklonjeni. Tvoje procese (5249, 4200) nisam dirao; u trenutku čišćenja nisu ni radili.

**Otvorena pitanja:** nema novih.

## Posle izveštaja: mejl o promeni datuma i redosled sala

**Mejl o promeni datuma (EVT-09):**

- Šalje se kad vlasnik objekta ili admin promeni datum događaja koji ima vlasnika. Ne šalje se kad događaj nema vlasnika, kad je datum isti i kad je izmena odbijena.
- Svaki aktivni vlasnik događaja dobija poseban mejl, samo sa svojom adresom. Urednici i posmatrači ne dobijaju mejl.
- Sadržaj: objekat, naziv događaja, novi i prethodni datum, link na događaj.
- Jezik je onoga ko menja datum, jer nalog još ne čuva jezik (isto kao obaveštenje članu tima objekta).
- Mejlovi vlasnicima idu paralelno. Ako slanje ne uspe, datum ostaje promenjen, a greška ide u log bez adrese.
- **API:** `EventDateNotice`, `IEventDateMailer`, `SmtpEventDateMailer`, `Resources/EventDateEmail*.resx` (en, sr-Latn), `IVenueEventStore.FindDateNoticeAsync`; `VenueEventService.UpdateAsync` prima jezik.
- **Web:** tekstovi u dijalogu izmene, na stranici događaja kod objekta i admina i u podešavanjima organizatora kažu da vlasnici dobijaju mejl.
- **Plan:** EVT-09 i 19.1.

**Redosled sala:** odluka je zapisana u 8.5. Sale se zasad prikazuju po nazivu. Ako pilot objekat zatraži ručni redosled, on se čuva na sali objekta, a podešava se u „Sale i rasporedi“.

**Provera:**

- `dotnet build` i web build bez upozorenja; testovi 1/1; prettier čist.
- API skript sa Mailpit-om: ALL PASSED (13 provera: bez vlasnika, isti datum, srpski i engleski mejl, dva vlasnika, urednik, odbijena izmena).
- `ui-date.mjs`: ALL PASSED.
- Privremeno okruženje je očišćeno.

**Zapažanje o lokalnom okruženju:** lokalni Mailpit (`docker-compose.yml`) odgovara tek posle ~8 s po konekciji i prima ih jednu po jednu. Razlog je obrnuta DNS pretraga klijenta u Docker-u. Zato i kod za prijavu lokalno stiže ~8 s, a promena datuma sa dva vlasnika traje ~16 s.
- Na zasebnom probnom kontejneru `MP_SMTP_DISABLE_RDNS=true` je spustio to vreme na 0,01 s.
- Kod pravog provajdera ovog kašnjenja nema.
- `MP_SMTP_DISABLE_RDNS: 'true'` je dodat servisu `mail` u `docker-compose.yml`. Važi tek kad se kontejner ponovo napravi: `docker compose up -d mail`.
