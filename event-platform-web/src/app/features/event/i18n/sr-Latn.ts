import type en from './en';

export default {
  publish: {
    intro: 'Priprema događaja je besplatna. Aktivacija otključava sve što restoran i gosti koriste na dan proslave.',
    status: 'Status',
    notActive: 'Nije aktiviran',
    active: 'Aktiviran',
    notActiveText: 'Gosti, raspored i obroci su sačuvani, ali ih restoran, doček i kuhinja još ne vide.',
    activeText: 'Restoran, doček i kuhinja sada vide spisak gostiju i raspored, a stranica za goste je objavljena.',
    unlocks: 'Aktivacija otključava',
    unlockVenue: 'Restoran: spisak gostiju i raspored po stolovima, štampa i izvoz',
    unlockReception: 'Doček: pronalaženje gosta i njegovog stola za par sekundi',
    unlockKitchen: 'Kuhinja: obroci po stolovima i ukupno',
    unlockExport: 'Vi: izvoz spiska i rasporeda u PDF i Excel',
    unlockGuests: 'Gosti: stranica događaja sa QR kodom',
    price: '{{ price }} jednokratno za ovaj događaj',
    priceNote: 'Bez pretplate. Kasnije izmene gostiju, rasporeda i datuma su uključene.',
    activate: 'Aktiviraj događaj',
    activating: 'Aktivacija',
    prototype: 'Prototip: bez pravog plaćanja, događaj se odmah aktivira.',
    activated: 'Događaj je aktiviran. Restoran sada može da pripremi dan proslave.',
    guestPage: 'Stranica za goste',
    guestPageText: 'Podelite link ili odštampajte QR kod za stolove i pozivnice.',
    openGuestPage: 'Otvori stranicu za goste',
    reset: 'Vrati na neaktivirano (prototip)',
  },
} satisfies typeof en;
