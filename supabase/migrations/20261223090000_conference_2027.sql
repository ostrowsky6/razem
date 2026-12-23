-- Konferencja Razem więcej 2027: termin, miejsce, zapisy i agenda ze szczegółami
-- (źródło: razemwiecej.budmat.com). Opisy punktów agendy są przykładowe, do podmiany przez Budmat.
alter table public.agenda_items add column if not exists description text check (description is null or char_length(description) <= 2000);
alter table public.agenda_items add column if not exists day date;

insert into public.events (id, title, starts_at, date_label, venue, description, registration_url, is_published) values (
  '00000000-0000-0000-0000-000000000001', 'Razem więcej. Konferencja Budmat 2027', '2027-01-28 15:00:00+01', '28–29 stycznia 2027', 'Hotel Narvil, Serock',
  'Dwa dni spotkań, nowości i świętowania z wykonawcami i partnerami Budmat. Organizator zapewnia nocleg w Hotelu Narvil z pełnym wyżywieniem.',
  'https://razemwiecej.budmat.com/', true)
on conflict (id) do update set title = excluded.title, starts_at = excluded.starts_at, date_label = excluded.date_label, venue = excluded.venue,
  description = excluded.description, registration_url = excluded.registration_url, is_published = true;

delete from public.agenda_items where event_id = '00000000-0000-0000-0000-000000000001';
insert into public.agenda_items (event_id, day, starts_at, title, description, sort) values
  ('00000000-0000-0000-0000-000000000001', '2027-01-28', '13:00', 'RAZEM się spotykamy',
   'Zameldowanie w Hotelu Narvil (13:00–15:00). Odbierz klucz do pokoju, zostaw bagaż i dołącz do nas w lobby. Lorem ipsum dolor sit amet, consectetur adipiscing elit.', 1),
  ('00000000-0000-0000-0000-000000000001', '2027-01-28', '15:00', 'RAZEM odkrywamy nowe możliwości',
   'Rozpoczęcie konferencji. Nowości w ofercie dachów, rynien, fasad i ogrodzeń oraz plany programu Razem więcej na 2027 rok. Lorem ipsum dolor sit amet, sed do eiusmod tempor.', 2),
  ('00000000-0000-0000-0000-000000000001', '2027-01-28', '19:00', 'RAZEM otwieramy nowy rozdział',
   'Rozpoczęcie gali. Podsumowanie roku i wyróżnienia dla partnerów Budmat. Ut enim ad minim veniam, quis nostrud exercitation.', 3),
  ('00000000-0000-0000-0000-000000000001', '2027-01-28', '20:00', 'RAZEM przy jednym stole',
   'Uroczysta kolacja dla wszystkich uczestników. Duis aute irure dolor in reprehenderit in voluptate velit esse.', 4),
  ('00000000-0000-0000-0000-000000000001', '2027-01-28', '21:30', 'RAZEM przeżywamy wyjątkowe chwile',
   'Gwiazda wieczoru. Nazwisko artysty ogłosimy wkrótce. Excepteur sint occaecat cupidatat non proident.', 5);
