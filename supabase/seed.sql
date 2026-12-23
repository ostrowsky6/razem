-- Domyślne uprawnienia ról (zgodne z macierzą w panelu administratora)
insert into public.permissions (key, label, area) values
  ('warranty.submit', 'Zgłasza zakupy i rejestruje gwarancje', 'Program'),
  ('points.view', 'Widzi punkty firmy', 'Program'),
  ('team.manage', 'Zarządza pracownikami firmy', 'Program'),
  ('community.ask', 'Zadaje pytania', 'Społeczność'),
  ('community.answer', 'Odpowiada na pytania', 'Społeczność'),
  ('community.moderate', 'Moderuje wpisy', 'Społeczność'),
  ('leave.request', 'Składa wnioski urlopowe', 'Zespół'),
  ('leave.approve', 'Zatwierdza wnioski urlopowe', 'Zespół'),
  ('admin.users', 'Zarządza użytkownikami i rolami', 'Administracja')
on conflict (key) do nothing;

insert into public.role_permissions (role, permission) values
  ('moderator','community.ask'),('moderator','community.answer'),('moderator','community.moderate'),
  ('dyrektor','warranty.submit'),('dyrektor','points.view'),('dyrektor','team.manage'),('dyrektor','community.ask'),('dyrektor','community.answer'),('dyrektor','leave.request'),('dyrektor','leave.approve'),
  ('wykonawca','warranty.submit'),('wykonawca','points.view'),('wykonawca','team.manage'),('wykonawca','community.ask'),('wykonawca','community.answer'),('wykonawca','leave.request'),
  ('pracownik','warranty.submit'),('pracownik','points.view'),('pracownik','community.ask'),('pracownik','leave.request'),
  ('dystrybutor','community.ask'),('dystrybutor','community.answer'),
  ('klient','community.ask')
on conflict do nothing;

insert into public.events (id, title, venue, description, is_published) values
  ('00000000-0000-0000-0000-000000000001', 'Razem więcej. Konferencja Budmat 2027', 'Hotel Narvil, Serock',
   'Dwa dni spotkań, nowości i świętowania z wykonawcami i partnerami Budmat.', true)
on conflict (id) do nothing;
-- Termin i agenda: migracja 20261223090000_conference_2027.sql

-- Przykładowe nagrody (do zastąpienia katalogiem od Budmat)
insert into public.rewards (title, description, points_cost, sort)
select * from (values
  ('Kurtka robocza Budmat', 'Przykładowa nagroda: ocieplana kurtka z logo programu.', 800, 1),
  ('Zestaw narzędzi dekarskich', 'Przykładowa nagroda: nożyce, zaginarka, młotek dekarski.', 1500, 2),
  ('Bon 500 zł na materiały', 'Przykładowa nagroda: do wykorzystania w oddziałach Budmat.', 4000, 3)
) v(title, description, points_cost, sort)
where not exists (select 1 from public.rewards);
