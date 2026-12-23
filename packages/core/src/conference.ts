/** Konferencja Razem więcej 2027 (razemwiecej.budmat.com). Tryb demonstracyjny i zapas, gdy baza nie odpowiada; źródłem prawdy jest tabela events. */
export type AgendaItem = { time: string; title: string; description: string | null };
export type ConferenceData = {
  title: string; date: string; venue: string; description: string; registrationUrl: string | null; startsAt: string | null; agenda: AgendaItem[];
};

export const conference2027: ConferenceData = {
  title: 'Razem więcej. Konferencja Budmat 2027',
  date: '28–29 stycznia 2027',
  venue: 'Hotel Narvil, Serock',
  description: 'Dwa dni spotkań, nowości i świętowania z wykonawcami i partnerami Budmat. Organizator zapewnia nocleg w Hotelu Narvil z pełnym wyżywieniem.',
  registrationUrl: 'https://razemwiecej.budmat.com/',
  startsAt: '2027-01-28T15:00:00+01:00',
  agenda: [
    { time: '13:00', title: 'RAZEM się spotykamy', description: 'Zameldowanie w Hotelu Narvil (13:00–15:00). Odbierz klucz do pokoju, zostaw bagaż i dołącz do nas w lobby. Lorem ipsum dolor sit amet, consectetur adipiscing elit.' },
    { time: '15:00', title: 'RAZEM odkrywamy nowe możliwości', description: 'Rozpoczęcie konferencji. Nowości w ofercie dachów, rynien, fasad i ogrodzeń oraz plany programu Razem więcej na 2027 rok. Lorem ipsum dolor sit amet, sed do eiusmod tempor.' },
    { time: '19:00', title: 'RAZEM otwieramy nowy rozdział', description: 'Rozpoczęcie gali. Podsumowanie roku i wyróżnienia dla partnerów Budmat. Ut enim ad minim veniam, quis nostrud exercitation.' },
    { time: '20:00', title: 'RAZEM przy jednym stole', description: 'Uroczysta kolacja dla wszystkich uczestników. Duis aute irure dolor in reprehenderit in voluptate velit esse.' },
    { time: '21:30', title: 'RAZEM przeżywamy wyjątkowe chwile', description: 'Gwiazda wieczoru. Nazwisko artysty ogłosimy wkrótce. Excepteur sint occaecat cupidatat non proident.' },
  ],
};

/** Ile zostało do startu: dni, godziny, minuty, sekundy (null po rozpoczęciu). */
export function countdown(startsAt: string | null, now = Date.now()) {
  if (!startsAt) return null;
  const ms = new Date(startsAt).getTime() - now;
  if (!(ms > 0)) return null;
  const s = Math.floor(ms / 1000);
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** Polska odmiana: 1 dzień, 2 dni, 5 dni (dla godzin, minut, sekund). */
export function plural(n: number, one: string, few: string, many: string) {
  if (n === 1) return one;
  const t = n % 10, h = n % 100;
  return t >= 2 && t <= 4 && (h < 12 || h > 14) ? few : many;
}

/** Fakty z budmat.com („Dlaczego Budmat?”). */
export const budmatFacts = [
  { value: '35 lat', label: 'rozwoju, od 1992 roku' },
  { value: '2000+', label: 'osób w zespole Budmat' },
  { value: '100+', label: 'chronionych rozwiązań' },
  { value: 'do 50 lat', label: 'gwarancji na produkty' },
];
