# Budmat razem więcej

Aplikacja mobilna (iOS, Android) i webowa programu lojalnościowego Budmat dla wykonawców i firm.

| Część | Technologia | Katalog |
|---|---|---|
| Aplikacja mobilna | Expo SDK 58, React Native, Expo Router | `apps/mobile` |
| Web i panele | Next.js 16, Tailwind 4 | `apps/web` |
| Wygląd (jasny / ciemny) | wspólne tokeny | `packages/theme` |
| Backend | Supabase (Postgres, Auth, Storage, RLS) | `supabase` |

## Uruchomienie

Wymagany Node.js 22 lub nowszy.

```bash
npm install
cp .env.example .env        # bez kluczy działa tryb demonstracyjny
npm run web                 # http://localhost:3000
npm run mobile              # Expo: zeskanuj kod QR aplikacją Expo Go lub uruchom emulator
```

## Testy

```bash
npm run typecheck
npm run test:db             # zasady dostępu w bazie na Postgresie w pamięci
npm run build:web
```

## Baza danych

Schemat: `supabase/migrations`. Dane startowe (uprawnienia ról, agenda): `supabase/seed.sql`.
Po założeniu projektu w Supabase: `npx supabase link` i `npx supabase db push`, a klucze wpisz do `.env`.

## Przed publikacją w sklepach

- konta: Apple Developer, Google Play Console, Expo (EAS), Supabase (region UE),
- polityka prywatności i regulamin pod stałym adresem URL,
- formularze Data safety (Google) i App Privacy (Apple),
- konto testowe dla recenzentów sklepów.

Zasady pracy nad kodem: [CLAUDE.md](CLAUDE.md).

## Konto i program (gałąź feat/konto)

- Rejestracja: konto firmowe (nazwa firmy + NIP) od razu tworzy wniosek o dołączenie do programu; konto prywatne może dołączyć później z ekranu Program.
- Wnioski zatwierdza administrator funkcją `decide_program_application` (tworzy firmę i nadaje rolę Wykonawca).
- Usuwanie konta: funkcja `supabase/functions/delete-account`. Wdrożenie: `supabase functions deploy delete-account`. Klucz `service_role` jest dostępny tylko po stronie serwera.
- Bez kluczy Supabase aplikacja działa w trybie demonstracyjnym: konto i wniosek zapisują się lokalnie na urządzeniu.

## Projekt testowy Supabase

- Nazwa: Razem, region eu-west-1 (Irlandia), plan darmowy.
- Skopiuj do `apps/mobile/.env` i `apps/web/.env.local` (klucz publiczny, bezpieczny w aplikacji):

```
EXPO_PUBLIC_SUPABASE_URL=https://guakrtllxuhbbdckjeqj.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_pJGcYEVILSO9kqmw8jn7sQ_raszp_Mu
NEXT_PUBLIC_SUPABASE_URL=https://guakrtllxuhbbdckjeqj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_pJGcYEVILSO9kqmw8jn7sQ_raszp_Mu
```

- Konto recenzenta istnieje (`recenzja@budmat.com`); hasło trzyma właściciel projektu, nie repozytorium.
