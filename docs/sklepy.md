# Publikacja w App Store i Google Play

Lista tego, co aplikacja już spełnia, co trzeba ustawić przy kontach i co wpisać w formularzach sklepów.

## Co jest w kodzie

| Wymaganie | Gdzie |
|---|---|
| Usuwanie konta w aplikacji (Apple 5.1.1(v), Google User Data) | Profil → Ustawienia konta → Usuń konto; funkcja `supabase/functions/delete-account` |
| Usuwanie konta bez aplikacji, przez stronę (Google) | strona `/usun-konto` (logowanie + usunięcie albo e-mail na rodo@budmat.com) |
| Polityka prywatności w aplikacji i pod adresem URL | ekran Regulamin i prywatność, strona `/prywatnosc`; treść w `packages/core/src/legal.ts` |
| Regulamin | ekran w aplikacji, strona `/regulamin` |
| Strona wsparcia (Apple: Support URL) | `/pomoc` |
| Wycofanie zgody marketingowej | Ustawienia → Zgody |
| Treści bez konta (Apple 5.1.1: nie wymuszamy logowania) | Konferencja i opis programu bez logowania |
| Reset hasła z linkiem | link prowadzi na `/nowe-haslo` |
| Privacy manifest iOS, brak śledzenia | `app.json` → `ios.privacyManifests` |
| Szyfrowanie tylko standardowe (HTTPS) | `ios.config.usesNonExemptEncryption: false` |
| Bez zbędnych uprawnień Androida | `android.permissions: []`, zablokowane mikrofon i nakładki |
| Treści użytkowników (Apple 1.2, Google UGC): zgłaszanie, blokowanie, zasady, ukrycie po 3 zgłoszeniach, powiadomienie moderatorów | Społeczność, `/legal/zasady`, migracja `20261223050000_community.sql` |
| Zdjęcia do pytań: dostęp do galerii i aparatu z opisem po polsku | `app.json` → plugin `expo-image-picker` |
| Lokalizacja tylko „podczas używania”, do wskazania najbliższego oddziału, nie wysyłana | `app.json` → plugin `expo-location` |
| Mapa oddziałów: iOS Apple Maps, Android Google Maps | `react-native-maps`; **przed buildem na Androida** dodaj klucz Google Maps: `android.config.googleMaps.apiKey` w `app.json` |
| Tylko telefon (bez zrzutów na iPada) | `ios.supportsTablet: false` |
| Motyw jasny, ciemny, systemowy; dostępność | `@budmat/theme`, komponenty w `src/ui` |
| Buildy i wersje | `apps/mobile/eas.json` (numer buildu rośnie sam) |

## Zanim wyślesz do recenzji

1. **Supabase (produkcja)**: projekt w regionie UE (test: eu-west-1 Irlandia) na planie Pro: darmowy usypia się po tygodniu bez ruchu i nie ma kopii zapasowych. Na Pro włącz ochronę przed wyciekniętymi hasłami (Authentication → Policies). Klucze do `.env`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_…` dla webu.
2. **Migracje**: `supabase db push`, potem `supabase/seed.sql` z prawdziwą agendą.
3. **Funkcja usuwania konta**: `supabase functions deploy delete-account`.
4. **Własny serwer poczty (SMTP)** w Supabase → Authentication → Emails → SMTP Settings. Dopiero wtedy Supabase pozwala wgrać polskie szablony z `supabase/templates/` (tematy w `subjects.json`); bez SMTP maile są domyślne, angielskie i bez kodu. Wbudowana poczta Supabase ma bardzo niski limit wysyłki i nie nadaje się do produkcji: bez tego recenzent może nie dostać maila z potwierdzeniem lub resetem hasła. Nadawca np. `noreply@budmat.com`, szablony maili po polsku.
5. **Adresy przekierowań** w Authentication → URL Configuration: `https://<domena>/nowe-haslo`.
6. **Domena wersji webowej**: wdrożyć `apps/web` (np. Vercel) i ustawić `EXPO_PUBLIC_WEB_URL` (domyślnie `https://razem.budmat.com`). Strony `/prywatnosc`, `/regulamin`, `/pomoc`, `/usun-konto` muszą działać przed wysłaniem.
7. **Konto recenzenta**: utwórz użytkownika `recenzja@budmat.com` w Authentication (Auto confirm), uruchom `supabase/review/review-account.sql`. Hasło podaj tylko w formularzu sklepu.
8. **Prawnik / osoba od RODO** czyta `packages/core/src/legal.ts` (polityka i regulamin) i zatwierdza.
9. **Konto administratora** dla Budmat: rola `admin` w tabeli `profiles`, żeby zatwierdzać wnioski firm.

## Konta deweloperskie

- **Apple Developer Program** (99 USD rocznie). Konto organizacji wymaga numeru D-U-N-S. Jednoosobową działalność zwykle rejestruje się jako osobę, wtedy w sklepie jako sprzedawca widnieje imię i nazwisko właściciela.
- **Google Play Console** (jednorazowo 25 USD). Na koncie osobistym założonym po 13 listopada 2023 przed publikacją trzeba przeprowadzić test zamknięty: co najmniej 12 testerów przez 14 dni bez przerwy. Konto organizacji (wymaga D-U-N-S) tego nie wymaga.

## App Store Connect: co wpisać

- **Kategoria**: Biznes. **Ocena wiekowa**: w kwestionariuszu zaznacz treści generowane przez użytkowników (Społeczność) z moderacją; wynik zwykle 12+ lub zgodnie z ankietą.
- **Privacy Policy URL**: `https://<domena>/prywatnosc`. **Support URL**: `https://<domena>/pomoc`.
- **App Privacy** (dane powiązane z użytkownikiem, bez śledzenia, cel: funkcjonowanie aplikacji):
  - Contact Info: Name, Email Address, Phone Number, Physical Address (opcjonalne dane konta: telefon, adres, NIP do faktury)
  - Identifiers: User ID
  - User Content: Photos or Videos (zdjęcia do pytań), Other User Content (pytania i odpowiedzi w Społeczności)
  - Lokalizacja: nie zaznaczaj (używana tylko na urządzeniu, nie trafia na serwer)
  - Purchases: Purchase History (zamówienia i wymiany nagród powiązane z firmą)
  - Tracking: **No**
- **Export compliance**: aplikacja używa tylko standardowego szyfrowania (HTTPS), ustawione w buildzie.
- **Sign in with Apple** nie jest wymagane: logowanie wyłącznie e-mailem i hasłem, bez Google czy Facebooka.
- **Notatka dla recenzenta** (App Review Information):

  > Konto testowe: recenzja@budmat.com / [hasło]. To konto należy do firmy już przyjętej do programu, więc widać punkty i gwarancje. Nowe konta firmowe czekają na zatwierdzenie przez Budmat (weryfikacja NIP). Cała zawartość aplikacji wymaga logowania (program dla klientów Budmat); przed zalogowaniem dostępne są rejestracja, reset hasła oraz regulamin i polityka prywatności. Usuwanie konta: Profil → Ustawienia konta → Usuń konto.

## Google Play Console: co wpisać

- **Kategoria**: Biznes. **Grupa docelowa**: 18+ (aplikacja dla firm, nie dla dzieci).
- **Reklamy**: nie. **Dostęp do aplikacji**: część funkcji wymaga logowania → podaj konto recenzenta jak wyżej.
- **Ocena treści (IARC)**: zaznacz, że użytkownicy mogą się komunikować i udostępniać treści (Społeczność), z moderacją i blokowaniem; brak przemocy i zakupów.
- **Bezpieczeństwo danych (Data safety)**:
  - Zbierane: Dane osobowe (imię i nazwisko, e-mail, identyfikatory użytkownika; opcjonalnie telefon, adres i NIP podawane w ustawieniach konta); Zdjęcia (do pytań w Społeczności); Wiadomości w aplikacji (pytania i odpowiedzi)
  - Aktywność w aplikacji: historia zakupów (zamówienia, wymiany nagród)
  - Lokalizacja: nie zbierana (przetwarzana tylko na urządzeniu)
  - Udostępniane podmiotom trzecim: nie
  - Cel: funkcje aplikacji, zarządzanie kontem
  - Szyfrowanie w transmisji: tak
  - Użytkownik może poprosić o usunięcie danych: tak, URL `https://<domena>/usun-konto`
- **Polityka prywatności**: `https://<domena>/prywatnosc`.

## Grafiki do sklepów

- iPhone: zrzuty 6,9" (1320 × 2868), 3 do 10 sztuk.
- Android: co najmniej 2 zrzuty telefonu oraz grafika promocyjna 1024 × 500.
- Proponowane ekrany: Konferencja (hero i agenda), Program z „Dołącz do programu”, punkty i gwarancje, rejestracja, ustawienia z motywem ciemnym.

## Budowanie i wysyłka

```bash
cd apps/mobile
npx eas-cli build --platform all --profile production
npx eas-cli submit --platform ios --latest      # TestFlight, potem recenzja
npx eas-cli submit --platform android --latest  # ścieżka testów wewnętrznych (szkic)
```

## Do zrobienia przed wersją 1

- Adres strony zapisów na konferencję: `update events set registration_url = 'https://...'`.
- Formularz zgłaszania gwarancji ze zdjęciem lub plikiem dokumentu sprzedaży (zakres wersji 1). Po dodaniu: uprawnienie do zdjęć z opisem po polsku i aktualizacja formularzy prywatności.
- Logowanie i rejestracja na stronie (wersja webowa).

## Logowanie i maile

- Aplikacja i web pokazują treść dopiero po zalogowaniu: hasłem albo 6-cyfrowym kodem z maila (`signInWithOtp` + `verifyOtp`, `shouldCreateUser: false`).
- Kod w mailu pojawi się dopiero po podpięciu własnego SMTP w Supabase i wgraniu szablonów z `supabase/templates/` (zawierają `{{ .Token }}`). Domyślne maile Supabase mają tylko link.
- W Supabase → Authentication → Providers → Email ustaw długość kodu na 6 cyfr.
