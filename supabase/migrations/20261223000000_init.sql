-- Budmat razem więcej: schemat początkowy
-- Zasada: każda tabela ma włączone RLS. Uprawnienia sprawdza baza, nie aplikacja.


-- ---------- typy ----------
create type public.app_role as enum ('admin','moderator','dyrektor','wykonawca','pracownik','dystrybutor','klient');
create type public.account_status as enum ('active','invited','pending','blocked');
create type public.warranty_status as enum ('pending','active','rejected');
create type public.leave_type as enum ('wypoczynkowy','na_zadanie','okolicznosciowy','odbior_godzin');
create type public.leave_status as enum ('pending','approved','rejected','cancelled');
create type public.report_status as enum ('new','removed','dismissed','author_blocked');
create type public.report_reason as enum ('spam','offensive','false_info','privacy','other');

-- ---------- firmy i profile ----------
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 200),
  nip text unique,
  points integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  phone text,
  role public.app_role not null default 'klient',
  status public.account_status not null default 'active',
  company_id uuid references public.companies(id) on delete set null,
  supervisor_id uuid references public.profiles(id) on delete set null,
  job_title text,
  leave_days_per_year smallint not null default 26 check (leave_days_per_year between 0 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.profiles(company_id);
create index on public.profiles(supervisor_id);

-- ---------- uprawnienia ----------
create table public.permissions (
  key text primary key,            -- np. 'warranty.submit'
  label text not null,
  area text not null               -- 'Program' | 'Społeczność' | 'Zespół' | 'Administracja'
);

create table public.role_permissions (
  role public.app_role not null,
  permission text not null references public.permissions(key) on delete cascade,
  primary key (role, permission)
);

create table public.user_permission_overrides (
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission text not null references public.permissions(key) on delete cascade,
  allowed boolean not null,
  primary key (user_id, permission)
);

-- ---------- funkcje pomocnicze (security definer, by RLS nie zapętlało się) ----------
create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create or replace function public.my_company() returns uuid
language sql stable security definer set search_path = public as $$
  select company_id from public.profiles where id = auth.uid() and status = 'active'
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when public.my_role() is null then false
    when public.my_role() = 'admin' then true
    else coalesce(
      (select allowed from public.user_permission_overrides where user_id = auth.uid() and permission = p),
      exists (select 1 from public.role_permissions where role = public.my_role() and permission = p))
  end
$$;

-- ---------- konferencja ----------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz,
  venue text,
  description text,
  is_published boolean not null default false
);

create table public.agenda_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  starts_at time not null,
  title text not null,
  sort smallint not null default 0
);

create table public.event_registrations (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- ---------- program: punkty i gwarancje ----------
create table public.points_ledger (
  id bigint generated always as identity primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
create index on public.points_ledger(company_id, created_at desc);

create table public.warranties (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  submitted_by uuid references public.profiles(id) on delete set null,
  product text not null,
  document_no text not null,
  purchase_date date,
  status public.warranty_status not null default 'pending',
  valid_until date,
  file_path text,               -- storage: warranties/<company_id>/<file>
  created_at timestamptz not null default now()
);
create index on public.warranties(company_id, created_at desc);

-- ---------- społeczność ----------
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 5 and 4000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.questions(created_at desc);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (char_length(body) between 2 and 4000),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.answers(question_id, created_at);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references public.questions(id) on delete cascade,
  answer_id uuid references public.answers(id) on delete cascade,
  path text not null,          -- storage: community/<user_id>/<file>
  mime text not null check (mime in ('image/jpeg','image/png','application/pdf')),
  size_bytes integer not null check (size_bytes <= 10485760),
  check ((question_id is null) <> (answer_id is null))
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  question_id uuid references public.questions(id) on delete cascade,
  answer_id uuid references public.answers(id) on delete cascade,
  reason public.report_reason not null,
  status public.report_status not null default 'new',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check ((question_id is null) <> (answer_id is null))
);

create table public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ---------- zespół: urlopy ----------
create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  approver_id uuid references public.profiles(id) on delete set null,
  type public.leave_type not null default 'wypoczynkowy',
  date_from date not null,
  date_to date not null,
  note text check (char_length(note) <= 1000),
  status public.leave_status not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  decision_reason text check (char_length(decision_reason) <= 1000),
  created_at timestamptz not null default now(),
  check (date_to >= date_from)
);
create index on public.leave_requests(approver_id, status);
create index on public.leave_requests(employee_id, date_from desc);

-- ---------- powiadomienia ----------
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  link text,                    -- ścieżka w aplikacji, np. /team/leave/<id>
  read_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications(user_id, created_at desc);

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('ios','android','web')),
  updated_at timestamptz not null default now()
);

create table public.consents (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  push_enabled boolean not null default true,
  analytics boolean not null default false,
  marketing boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ---------- triggery ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- nowy użytkownik z auth → profil (rola domyślna: klient)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1)));
  insert into public.consents (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- użytkownik nie może sam zmienić sobie roli, statusu, firmy ani przełożonego
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null = klucz serwisowy (Edge Functions, panel Supabase): wtedy wolno
  if auth.uid() is not null and not public.is_admin() and (new.role <> old.role or new.status <> old.status
      or new.company_id is distinct from old.company_id or new.supervisor_id is distinct from old.supervisor_id
      or new.leave_days_per_year <> old.leave_days_per_year) then
    raise exception 'Tylko administrator może zmieniać rolę, status, firmę i przełożonego';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles for each row execute function public.guard_profile_update();

-- wniosek urlopowy: przełożony ustawiany automatycznie
create or replace function public.leave_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.employee_id := auth.uid();
  new.status := 'pending';
  new.decided_by := null; new.decided_at := null; new.decision_reason := null;
  select supervisor_id into new.approver_id from public.profiles where id = auth.uid();
  if new.approver_id is null then
    raise exception 'Brak przypisanego przełożonego. Poproś administratora o przypisanie.';
  end if;
  return new;
end $$;
create trigger leave_insert before insert on public.leave_requests for each row execute function public.leave_before_insert();

-- decyzja: tylko przełożony (lub admin), tylko pending -> approved/rejected; pracownik może anulować swój pending
create or replace function public.leave_before_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'pending' then raise exception 'Ten wniosek ma już decyzję'; end if;
  if new.status in ('approved','rejected') then
    if not (old.approver_id = auth.uid() or public.is_admin()) then raise exception 'Brak uprawnień do decyzji'; end if;
    new.decided_by := auth.uid(); new.decided_at := now();
  elsif new.status = 'cancelled' then
    if old.employee_id <> auth.uid() then raise exception 'Anulować może tylko autor wniosku'; end if;
  end if;
  new.employee_id := old.employee_id; new.approver_id := old.approver_id;
  new.date_from := old.date_from; new.date_to := old.date_to; new.type := old.type;
  return new;
end $$;
create trigger leave_update before update on public.leave_requests for each row execute function public.leave_before_update();

-- powiadomienia o urlopach (push wysyła Edge Function "push" z webhooka na tabeli notifications)
create or replace function public.leave_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare emp text; rng text;
begin
  select full_name into emp from public.profiles where id = new.employee_id;
  rng := to_char(new.date_from,'DD.MM.YYYY') || case when new.date_to > new.date_from then ' – ' || to_char(new.date_to,'DD.MM.YYYY') else '' end;
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, title, body, link)
    values (new.approver_id, 'Nowy wniosek urlopowy', emp || ' prosi o wolne: ' || rng || '.', '/team/leave/' || new.id);
  elsif new.status in ('approved','rejected') and old.status = 'pending' then
    insert into public.notifications (user_id, title, body, link) values
      (new.employee_id,
       case when new.status = 'approved' then 'Twój urlop został zatwierdzony' else 'Twój wniosek został odrzucony' end,
       rng || coalesce('. Powód: ' || new.decision_reason, '.'), '/team/leave/' || new.id),
      (new.decided_by,
       case when new.status = 'approved' then 'Urlop zatwierdzony' else 'Wniosek odrzucony' end,
       emp || ', ' || rng || '. Pracownik został powiadomiony.', '/team/leave/' || new.id);
  end if;
  return new;
end $$;
create trigger leave_notify_ins after insert on public.leave_requests for each row execute function public.leave_notify();
create trigger leave_notify_upd after update on public.leave_requests for each row execute function public.leave_notify();

-- odpowiedź na pytanie → powiadomienie autora
create or replace function public.answer_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare qa uuid;
begin
  select author_id into qa from public.questions where id = new.question_id;
  if qa is not null and qa <> new.author_id then
    insert into public.notifications (user_id, title, body, link)
    values (qa, 'Nowa odpowiedź na Twoje pytanie', left(new.body, 120), '/community/' || new.question_id);
  end if;
  return new;
end $$;
create trigger answers_notify after insert on public.answers for each row execute function public.answer_notify();

-- ---------- RLS ----------
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permission_overrides enable row level security;
alter table public.events enable row level security;
alter table public.agenda_items enable row level security;
alter table public.event_registrations enable row level security;
alter table public.points_ledger enable row level security;
alter table public.warranties enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.attachments enable row level security;
alter table public.reports enable row level security;
alter table public.user_blocks enable row level security;
alter table public.leave_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.consents enable row level security;

-- firmy: własna firma albo admin
create policy companies_read on public.companies for select using (id = public.my_company() or public.is_admin());
create policy companies_admin on public.companies for all using (public.is_admin()) with check (public.is_admin());

-- profile: siebie, ludzi z firmy, swojego zespołu; autorzy w społeczności widoczni przez widok public_profiles
create policy profiles_read on public.profiles for select using (
  id = auth.uid() or public.is_admin()
  or (company_id is not null and company_id = public.my_company())
  or supervisor_id = auth.uid());
create policy profiles_update_self on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy profiles_admin_delete on public.profiles for delete using (public.is_admin());

create view public.public_profiles with (security_invoker = false) as
  select id, full_name, role from public.profiles where status = 'active';

-- uprawnienia: wszyscy zalogowani czytają, zmienia admin
create policy perms_read on public.permissions for select using (auth.uid() is not null);
create policy role_perms_read on public.role_permissions for select using (auth.uid() is not null);
create policy role_perms_admin on public.role_permissions for all using (public.is_admin()) with check (public.is_admin());
create policy overrides_read on public.user_permission_overrides for select using (user_id = auth.uid() or public.is_admin());
create policy overrides_admin on public.user_permission_overrides for all using (public.is_admin()) with check (public.is_admin());

-- konferencja
create policy events_read on public.events for select using (is_published or public.is_admin());
create policy events_admin on public.events for all using (public.is_admin()) with check (public.is_admin());
create policy agenda_read on public.agenda_items for select using (exists (select 1 from public.events e where e.id = event_id and (e.is_published or public.is_admin())));
create policy agenda_admin on public.agenda_items for all using (public.is_admin()) with check (public.is_admin());
create policy reg_own on public.event_registrations for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid());

-- punkty i gwarancje: tylko własna firma
create policy points_read on public.points_ledger for select using (company_id = public.my_company() or public.is_admin());
create policy points_admin on public.points_ledger for insert with check (public.is_admin());
create policy warranties_read on public.warranties for select using (company_id = public.my_company() or public.is_admin());
create policy warranties_submit on public.warranties for insert with check (
  public.has_perm('warranty.submit') and company_id = public.my_company() and submitted_by = auth.uid() and status = 'pending');
create policy warranties_admin on public.warranties for update using (public.is_admin()) with check (public.is_admin());

-- społeczność: czytają zalogowani (bez ukrytych i zablokowanych autorów), piszą wg uprawnień
create policy questions_read on public.questions for select using (
  auth.uid() is not null and (not is_hidden or public.has_perm('community.moderate'))
  and not exists (select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = author_id));
create policy questions_insert on public.questions for insert with check (public.has_perm('community.ask') and author_id = auth.uid());
create policy questions_own_delete on public.questions for delete using (author_id = auth.uid() or public.has_perm('community.moderate'));
create policy questions_moderate on public.questions for update using (public.has_perm('community.moderate')) with check (public.has_perm('community.moderate'));

create policy answers_read on public.answers for select using (
  auth.uid() is not null and (not is_hidden or public.has_perm('community.moderate'))
  and not exists (select 1 from public.user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = author_id));
create policy answers_insert on public.answers for insert with check (public.has_perm('community.answer') and author_id = auth.uid());
create policy answers_own_delete on public.answers for delete using (author_id = auth.uid() or public.has_perm('community.moderate'));
create policy answers_moderate on public.answers for update using (public.has_perm('community.moderate')) with check (public.has_perm('community.moderate'));

create policy attachments_read on public.attachments for select using (auth.uid() is not null);
create policy attachments_insert on public.attachments for insert with check (
  (question_id is not null and exists (select 1 from public.questions q where q.id = question_id and q.author_id = auth.uid()))
  or (answer_id is not null and exists (select 1 from public.answers a where a.id = answer_id and a.author_id = auth.uid())));

create policy reports_insert on public.reports for insert with check (reporter_id = auth.uid() and status = 'new');
create policy reports_read on public.reports for select using (reporter_id = auth.uid() or public.has_perm('community.moderate'));
create policy reports_moderate on public.reports for update using (public.has_perm('community.moderate')) with check (public.has_perm('community.moderate'));

create policy blocks_own on public.user_blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- urlopy: pracownik swoje, przełożony swojego zespołu, admin wszystko
create policy leave_read on public.leave_requests for select using (employee_id = auth.uid() or approver_id = auth.uid() or public.is_admin());
create policy leave_insert on public.leave_requests for insert with check (public.has_perm('leave.request'));
create policy leave_update on public.leave_requests for update using (employee_id = auth.uid() or approver_id = auth.uid() or public.is_admin());

-- powiadomienia i tokeny: tylko własne
create policy notif_own_read on public.notifications for select using (user_id = auth.uid());
create policy notif_own_update on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tokens_own on public.push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy consents_own on public.consents for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('community', 'community', false, 10485760, array['image/jpeg','image/png','application/pdf']),
  ('warranties', 'warranties', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;

create policy community_read on storage.objects for select using (bucket_id = 'community' and auth.uid() is not null);
create policy community_upload on storage.objects for insert with check (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text);
create policy community_delete on storage.objects for delete using (bucket_id = 'community' and ((storage.foldername(name))[1] = auth.uid()::text or public.has_perm('community.moderate')));
create policy warranties_read_files on storage.objects for select using (bucket_id = 'warranties' and ((storage.foldername(name))[1] = public.my_company()::text or public.is_admin()));
create policy warranties_upload on storage.objects for insert with check (bucket_id = 'warranties' and (storage.foldername(name))[1] = public.my_company()::text and public.has_perm('warranty.submit'));
