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
  ('00000000-0000-0000-0000-000000000001', 'Konferencja Budmat razem więcej', 'Hotel Test, Serock',
   'Dzień nowości w ofercie, warsztatów dla wykonawców i spotkań ze społecznością Budmat.', true)
on conflict (id) do nothing;

insert into public.agenda_items (event_id, starts_at, title, sort) values
  ('00000000-0000-0000-0000-000000000001','09:00','Rejestracja i kawa powitalna',1),
  ('00000000-0000-0000-0000-000000000001','10:00','Otwarcie konferencji',2),
  ('00000000-0000-0000-0000-000000000001','10:30','Nowości w ofercie Budmat',3),
  ('00000000-0000-0000-0000-000000000001','12:00','Lunch',4),
  ('00000000-0000-0000-0000-000000000001','13:00','Warsztaty dla wykonawców',5),
  ('00000000-0000-0000-0000-000000000001','15:00','Program Razem więcej',6);

-- Przykładowe nagrody (do zastąpienia katalogiem od Budmat)
insert into public.rewards (title, description, points_cost, sort)
select * from (values
  ('Kurtka robocza Budmat', 'Przykładowa nagroda: ocieplana kurtka z logo programu.', 800, 1),
  ('Zestaw narzędzi dekarskich', 'Przykładowa nagroda: nożyce, zaginarka, młotek dekarski.', 1500, 2),
  ('Bon 500 zł na materiały', 'Przykładowa nagroda: do wykorzystania w oddziałach Budmat.', 4000, 3)
) v(title, description, points_cost, sort)
where not exists (select 1 from public.rewards);
