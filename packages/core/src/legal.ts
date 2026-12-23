/**
 * Dane firmy i dokumenty prawne aplikacji: jedno źródło dla aplikacji mobilnej i strony.
 * Treść przed publikacją musi sprawdzić osoba odpowiedzialna za RODO w Budmat.
 */

export const company = {
  name: 'Budmat Bogdan Więcek',
  address: 'ul. Otolińska 25, 09-407 Płock',
  nip: '774 001 50 83',
  privacyEmail: 'rodo@budmat.com',
  supportEmail: 'rodo@budmat.com',
  website: 'https://budmat.com',
} as const;

/** Adresy stron wymaganych przez sklepy. Domenę ustawia się zmienną środowiskową. */
export function legalUrls(webBase: string) {
  const b = webBase.replace(/\/$/, '');
  return {
    privacy: `${b}/prywatnosc`,
    terms: `${b}/regulamin`,
    support: `${b}/pomoc`,
    deleteAccount: `${b}/usun-konto`,
    newPassword: `${b}/nowe-haslo`,
  };
}

export type LegalSection = { heading: string; paragraphs: string[] };
export type LegalDoc = { slug: 'prywatnosc' | 'regulamin' | 'zasady'; title: string; updated: string; intro: string; sections: LegalSection[] };

const UPDATED = '23 grudnia 2026';

export const privacyPolicy: LegalDoc = {
  slug: 'prywatnosc',
  title: 'Polityka prywatności',
  updated: UPDATED,
  intro: `Ta polityka opisuje, jak ${company.name} przetwarza dane osobowe użytkowników aplikacji Budmat razem więcej (na telefon i w przeglądarce).`,
  sections: [
    {
      heading: 'Administrator danych',
      paragraphs: [
        `Administratorem danych jest ${company.name}, ${company.address}, NIP ${company.nip}.`,
        `W sprawach danych osobowych pisz na ${company.privacyEmail}.`,
      ],
    },
    {
      heading: 'Jakie dane zbieramy',
      paragraphs: [
        'Dane konta: imię i nazwisko, adres e-mail, hasło (przechowywane wyłącznie w postaci zaszyfrowanego skrótu).',
        'Dane firmy, jeśli dołączasz do programu: nazwa firmy i NIP.',
        'Dane, które sam dopiszesz w ustawieniach konta (wszystkie opcjonalne): telefon, adres, nazwa i NIP do faktury. Widzisz je tylko Ty i administrator Budmat.',
        'Dane programu: rola w aplikacji, saldo i historia punktów, zgłoszone gwarancje wraz z numerem i plikiem dokumentu sprzedaży.',
        'Wpisy w Społeczności: pytania, odpowiedzi i dołączone zdjęcia, a także zgłoszenia wpisów i lista zablokowanych przez Ciebie osób.',
        'Reklamacje wraz ze zdjęciami, zamówienia złożone w Budmat (numer, status, planowana dostawa) oraz wymiany punktów na nagrody.',
        'Kod karty wykonawcy przypisany do firmy, który pokazujesz przy kasie.',
        'Udzielone i wycofane zgody.',
        'Lokalizację telefonu aplikacja wykorzystuje tylko na Twoją prośbę, żeby wskazać najbliższy oddział: obliczenie odbywa się na urządzeniu, a lokalizacja nie jest nigdzie wysyłana ani zapisywana.',
        'Aplikacja nie korzysta z reklam, nie śledzi Cię w innych aplikacjach i witrynach i nie zbiera kontaktów ani danych o zdrowiu.',
      ],
    },
    {
      heading: 'Cele i podstawy przetwarzania',
      paragraphs: [
        'Prowadzenie konta, udział w programie Razem więcej, obsługa gwarancji i Społeczności: wykonanie umowy (art. 6 ust. 1 lit. b RODO).',
        'Moderacja Społeczności i reagowanie na zgłoszenia: prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).',
        'Przechowywanie dokumentów sprzedaży i rozliczeń: obowiązek prawny (art. 6 ust. 1 lit. c RODO).',
        'Bezpieczeństwo aplikacji, zapobieganie nadużyciom i dochodzenie roszczeń: prawnie uzasadniony interes administratora (art. 6 ust. 1 lit. f RODO).',
        'Informacje o nowościach i promocjach: Twoja zgoda (art. 6 ust. 1 lit. a RODO), którą możesz w każdej chwili wycofać.',
      ],
    },
    {
      heading: 'Co widzą inni użytkownicy',
      paragraphs: [
        'W Społeczności inni zalogowani użytkownicy widzą Twoje imię i nazwisko, rolę (np. Wykonawca, Inwestor), treść wpisów i dołączone zdjęcia. Nie pokazujemy adresu e-mail ani danych firmy.',
        'Nie dodawaj do wpisów danych innych osób, adresów ani zdjęć dokumentów z danymi osobowymi.',
      ],
    },
    {
      heading: 'Komu przekazujemy dane',
      paragraphs: [
        'Dane przechowujemy u dostawcy infrastruktury chmurowej (Supabase), na serwerach w Europejskim Obszarze Gospodarczym. Dostawca przetwarza dane wyłącznie na nasze polecenie, na podstawie umowy powierzenia.',
        'Jeśli dostawca korzysta z podmiotów spoza EOG, przekazanie odbywa się na podstawie standardowych klauzul umownych zatwierdzonych przez Komisję Europejską.',
        'Nie sprzedajemy danych i nie udostępniamy ich w celach reklamowych.',
      ],
    },
    {
      heading: 'Jak długo przechowujemy dane',
      paragraphs: [
        'Dane konta i wpisy w Społeczności przechowujemy do czasu usunięcia konta. Usunięcie konta usuwa też Twoje zdjęcia; treść wpisów zostaje bez Twojego imienia, żeby nie urywać rozmów innych osób.',
        'Po usunięciu konta usuwamy dane osobowe w ciągu 30 dni, w tym z kopii zapasowych. Punkty i gwarancje należą do firmy i zostają na jej koncie bez powiązania z Twoją osobą.',
        'Dokumenty sprzedaży przechowujemy tak długo, jak wymagają przepisy podatkowe i rachunkowe.',
      ],
    },
    {
      heading: 'Twoje prawa',
      paragraphs: [
        'Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia oraz sprzeciwu wobec przetwarzania opartego na uzasadnionym interesie.',
        'Zgodę na informacje marketingowe możesz wycofać w ustawieniach aplikacji albo pisząc do nas. Wycofanie zgody nie wpływa na zgodność z prawem wcześniejszego przetwarzania.',
        'Masz prawo wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych.',
      ],
    },
    {
      heading: 'Usunięcie konta',
      paragraphs: [
        'Konto usuniesz w aplikacji: Profil → Ustawienia konta → Usuń konto.',
        `Bez aplikacji zrobisz to na stronie /usun-konto albo pisząc z adresu przypisanego do konta na ${company.privacyEmail}.`,
      ],
    },
    {
      heading: 'Pamięć urządzenia',
      paragraphs: [
        'Aplikacja zapisuje na urządzeniu wybrany motyw i dane sesji, żeby nie trzeba było logować się za każdym razem. Strona internetowa używa tylko niezbędnej pamięci przeglądarki w tym samym celu i nie stosuje plików cookie do analityki ani reklam.',
      ],
    },
    {
      heading: 'Zmiany polityki',
      paragraphs: ['O istotnych zmianach poinformujemy w aplikacji przed ich wejściem w życie.'],
    },
  ],
};

export const terms: LegalDoc = {
  slug: 'regulamin',
  title: 'Regulamin aplikacji',
  updated: UPDATED,
  intro: `Regulamin określa zasady korzystania z aplikacji Budmat razem więcej prowadzonej przez ${company.name}, ${company.address}, NIP ${company.nip}.`,
  sections: [
    {
      heading: 'Czym jest aplikacja',
      paragraphs: [
        'Aplikacja pokazuje informacje o konferencji Budmat razem więcej i umożliwia udział w programie lojalnościowym Razem więcej dla firm i wykonawców.',
        'Korzystanie z aplikacji jest bezpłatne. Informacje o konferencji są dostępne bez konta.',
      ],
    },
    {
      heading: 'Konto',
      paragraphs: [
        'Konto może założyć pełnoletnia osoba. Podajesz prawdziwe dane i nie udostępniasz hasła innym osobom.',
        'Konto możesz w każdej chwili usunąć w aplikacji albo na stronie /usun-konto.',
        'Możemy zablokować konto, które narusza regulamin lub prawo, po wcześniejszym poinformowaniu, chyba że wymaga tego bezpieczeństwo innych użytkowników.',
      ],
    },
    {
      heading: 'Program Razem więcej',
      paragraphs: [
        'Do programu dołącza firma. Wniosek z nazwą firmy i NIP sprawdza Budmat. O decyzji informujemy w aplikacji.',
        'Punkty można wymienić na nagrody z katalogu w aplikacji. Przy wymianie punkty są od razu odejmowane; jeśli Budmat nie może wydać nagrody, punkty wracają na konto.',
        'Firma zbiera punkty za zakupy w Budmat potwierdzone dokumentem sprzedaży. Sposób naliczania punktów i dostępne nagrody Budmat podaje w aplikacji i może je zmieniać z wyprzedzeniem co najmniej 14 dni. Zebrane punkty nie przepadają z powodu takiej zmiany.',
        'Gwarancję zgłaszasz na podstawie dokumentu sprzedaży. Zgłoszenie w aplikacji nie zmienia warunków gwarancji producenta.',
        'Punkty nie podlegają wymianie na gotówkę.',
      ],
    },
    {
      heading: 'Społeczność',
      paragraphs: [
        'W Społeczności inwestorzy zadają pytania, a wykonawcy i doradcy Budmat na nie odpowiadają. Odpowiedzi to porady innych użytkowników, nie wiążąca opinia Budmat.',
        'Obowiązuje zero tolerancji dla treści obraźliwych, wulgarnych, nękających, dyskryminujących, nielegalnych, spamu i reklam. Szczegóły są w Zasadach społeczności.',
        'Każdy wpis możesz zgłosić, a każdego użytkownika zablokować. Zgłoszenia rozpatrujemy w ciągu 24 godzin: usuwamy wpisy naruszające zasady, a ich autorów możemy zablokować.',
      ],
    },
    {
      heading: 'Reklamacje i kontakt',
      paragraphs: [
        `Uwagi i reklamacje dotyczące aplikacji lub programu wysyłaj na ${company.supportEmail}. Odpowiadamy w ciągu 14 dni.`,
      ],
    },
    {
      heading: 'Postanowienia końcowe',
      paragraphs: [
        'Dane osobowe przetwarzamy zgodnie z Polityką prywatności.',
        'W sprawach nieuregulowanych stosuje się prawo polskie. Regulamin nie ogranicza praw konsumenta wynikających z przepisów.',
      ],
    },
  ],
};

export const communityRules: LegalDoc = {
  slug: 'zasady',
  title: 'Zasady społeczności',
  updated: UPDATED,
  intro: 'Społeczność Budmat razem więcej to miejsce na rzeczowe pytania o dachy, elewacje i materiały. Pomagamy sobie nawzajem.',
  sections: [
    {
      heading: 'Czego nie publikujemy',
      paragraphs: [
        'Treści obraźliwych, wulgarnych, nękających i dyskryminujących.',
        'Spamu, reklam, linków do sklepów i ofert usług.',
        'Danych osobowych innych osób, adresów i zdjęć dokumentów z danymi.',
        'Treści nielegalnych i takich, które mogą komuś zaszkodzić.',
      ],
    },
    {
      heading: 'Jak dbamy o porządek',
      paragraphs: [
        'Każdy wpis możesz zgłosić przyciskiem „Zgłoś”. Zgłoszenia sprawdzamy w ciągu 24 godzin.',
        'Wpis zgłoszony przez kilka osób znika od razu i czeka na decyzję moderatora.',
        'Możesz zablokować użytkownika: nie zobaczysz wtedy jego pytań ani odpowiedzi.',
        'Za łamanie zasad usuwamy wpisy i blokujemy konta.',
      ],
    },
    {
      heading: 'Dobre pytanie',
      paragraphs: ['Opisz, co robisz, jaki masz dach lub materiał i dodaj zdjęcie. Wykonawcy odpowiedzą konkretniej.'],
    },
  ],
};

export const legalDocs = { prywatnosc: privacyPolicy, regulamin: terms, zasady: communityRules } as const;
