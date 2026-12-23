# Budmat razem więcej: zasady projektu

Aplikacja programu lojalnościowego Budmat dla wykonawców i firm. Monorepo npm workspaces.
Ten plik czytają oba Claude Code (twój i kolegi). Trzymaj się go przy każdej zmianie.

## Struktura

- `apps/mobile`: aplikacja na iOS i Androida (Expo SDK 58, Expo Router, TypeScript). Zasady Expo: `apps/mobile/AGENTS.md`.
- `apps/web`: wersja webowa i panele (Next.js 16, App Router, Tailwind 4). Zasady Next.js: `apps/web/AGENTS.md`.
- `packages/theme`: wspólne tokeny wyglądu (kolory jasny i ciemny, odstępy, role). Jedyne źródło kolorów.
- `supabase/`: migracje SQL, dane startowe (`seed.sql`) i testy zasad dostępu (`tests/rls.test.mjs`).
- Wzór wyglądu i przepływów: klikalny prototyp „Budmat razem więcej: prototyp aplikacji” (artefakt w Claude).

## Zakres wersji 1 (do sklepów)

1. Konferencja: hero, termin, miejsce, agenda, zapis.
2. Program: widoczny przycisk „Dołącz do programu”, punkty, gwarancje z faktur.
3. Konto: **zawartość aplikacji i weba tylko po zalogowaniu** (mobile: `Stack.Protected` w `src/app/_layout.tsx`; web: `src/proxy.ts` + `AuthGate`, publiczne ścieżki w `src/lib/public-paths.ts`). Logowanie hasłem albo 6-cyfrowym kodem z maila. Rejestracja, reset hasła, profil, ustawienia (motyw), **usuwanie konta w aplikacji** (wymóg Apple i Google).
4. Społeczność: inwestorzy (rola klient, w UI „Inwestor”) pytają, wykonawcy odpowiadają; zdjęcia do pytań; **zgłaszanie wpisów, blokowanie autorów, zasady społeczności** (wymóg Apple 1.2). Moderacja w ciągu 24 h w Panelu Budmat (punkt 7).

5. Start (centrum jak w InPost): punkty, karta wykonawcy (QR z `companies.member_code`), aktywne zamówienie, szybkie akcje z ikonami (`QuickAction`) i lista „Twoje sprawy” (`TaskRow`); bez jednakowych kafelków z opisami.
6. Oddziały (`branches`, mapa + najbliższy), nagrody za punkty (`rewards`, `redeem_reward`, `set_redemption_status`), zamówienia i statusy dostaw (`orders`, `order_events`; zapis tylko admin/serwer, docelowo integracja z systemem sprzedaży), reklamacje ze zdjęciami (`complaints`), gwarancje ze zdjęciem faktury.

Zapis na konferencję jest na zewnętrznej stronie: `events.registration_url`.

7. Panel Budmat (rola `admin`, `apps/mobile/src/app/admin`): wszystkie konta (`admin_users()`), punkty firm (`admin_add_points`), wnioski do programu, gwarancje z podglądem faktury (`decide_warranty`), nagrody z powiadomieniem „gotowa do odbioru” (`set_redemption_status`), moderacja społeczności, reklamacje. Konto recenzenta (`recenzja@budmat.com`) nigdy nie dostaje roli admin.

Na później: urlopy i panel dyrektora, panel administratora na webie. Schemat bazy już je obejmuje, ale UI nie budujemy, dopóki nie wejdą w zakres.

## Zasady kodu

- **Kolory tylko z `@budmat/theme`.** Na mobile `useTheme().c.<token>`, na webie klasy `bg-bm-*`, `text-bm-*`. Żadnych kodów `#hex` w komponentach (wyjątek: hero na stałym granatowym tle).
- **Motyw:** jasny, ciemny i systemowy (domyślny). Mobile: `ThemeProvider` + `Appearance.setColorScheme`. Web: skrypt w `<head>` ustawia `data-theme` przed pierwszym malowaniem.
- **Komponenty wspólne** (`apps/mobile/src/ui`): Text, Screen, Card, Button, ListRow, Badge, Segmented, BackHeader. Nowy ekran składa się z nich, nie z luźnych stylów.
- **Teksty po polsku, wielka litera tylko na początku** („Dołącz do programu”, nie „Dołącz Do Programu”). Rola to „Wykonawca” (nie „Wykonawca / dekarz”).
- **Dostępność:** obszar dotyku min. 48, `accessibilityRole` i etykiety na przyciskach i polach, nagłówki z `accessibilityRole="header"`, kontrast AA w obu motywach.
- **Bezpieczeństwo:** uprawnienia sprawdza baza (RLS i triggery w `supabase/migrations`), nigdy tylko UI. Każda nowa tabela ma `enable row level security`, polityki **i jawne `grant`** dla `anon`/`authenticated`/`service_role` w tej samej migracji (projekt Supabase nie nadaje ich automatycznie; wzór: `20261223030000_api_grants.sql`). Nowe funkcje `security definer`: `revoke execute ... from public, anon` i `grant` tylko tym, którzy mają je wołać. Bez widoków z `security_invoker = false`. Klucz `service_role` nigdy w aplikacji.
- **Zmiany w bazie** tylko nową migracją w `supabase/migrations/` (nie edytuj już wdrożonych). Projekt testowy Supabase „Razem” (`guakrtllxuhbbdckjeqj`, eu-west-1) jest połączony z GitHubem: migracje z `main` wdrażają się same. Po zmianie sprawdź ostrzeżenia w Supabase (Advisors). Do każdej reguły dostępu dopisz test w `supabase/tests/rls.test.mjs`.
- **Pakiety w aplikacji mobilnej:** wersje zgodne z SDK z `node_modules/expo/bundledNativeModules.json` (lub `npx @expo/agent-cli install` tam, gdzie jest sieć).
- Brak kluczy Supabase w `.env` = tryb demonstracyjny z danymi z `src/data/demo.ts` / `src/lib/demo.ts`. Aplikacja musi działać w obu trybach.

## Wymogi sklepów (App Store i Google Play)

- Szczegóły i odpowiedzi do formularzy: `docs/sklepy.md`. Aktualizuj go, gdy zmieniasz zbierane dane lub uprawnienia.
- Polityka prywatności i regulamin tylko w `packages/core/src/legal.ts` (używają ich mobile i web).
- Nowe uprawnienie telefonu (aparat, zdjęcia, powiadomienia) = opis po polsku w `app.json` + wpis w `docs/sklepy.md`.
- Nie usuwaj: usuwania konta w aplikacji i na `/usun-konto`, stron `/prywatnosc`, `/regulamin`, `/pomoc`, konta recenzenta (`supabase/review`).

## Przed oddaniem zmiany

```bash
npm run typecheck      # wszystkie pakiety
npm run test:db        # zasady dostępu w bazie
npm run build:web      # Next.js
```

Praca na gałęziach i pull requestach do `main`. Jeden wątek pracy = jedna gałąź (np. `feat/rejestracja`), żeby dwa Claude Code nie nadpisywały sobie zmian.
