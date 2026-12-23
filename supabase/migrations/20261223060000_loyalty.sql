-- Centrum aplikacji: oddziały, karta wykonawcy (kod QR), nagrody za punkty, zamówienia, reklamacje.

-- ---------- oddziały (dane publiczne) ----------
create table public.branches (
  id text primary key,
  name text not null,
  address text not null,
  city text not null,
  phone text,
  lat double precision,
  lng double precision,
  hours text,
  sort smallint not null default 0,
  is_active boolean not null default true
);
alter table public.branches enable row level security;
create policy branches_read on public.branches for select using (is_active or public.is_admin());
create policy branches_admin on public.branches for all using (public.is_admin()) with check (public.is_admin());
grant select on public.branches to anon, authenticated;
grant insert, update, delete on public.branches to authenticated;
grant all on public.branches to service_role;

insert into public.branches (id, name, address, city, phone, lat, lng, sort) values
  ('plock', 'Budmat Płock (siedziba)', 'ul. Otolińska 25, 09-407 Płock', 'Płock', '+48 502 197 197', null, null, 1),
  ('boryszewo', 'Budmat Materiały Budowlane Nowe Boryszewo', 'Nowe Boryszewo 88, 09-442 Rogozino', 'Nowe Boryszewo', '+48 24 262 57 53', 52.552882, 19.743026, 2),
  ('gostynin', 'Budmat Materiały Budowlane Gostynin', 'ul. Płocka 25, 09-500 Gostynin', 'Gostynin', '+48 24 235 76 46', 52.436341, 19.467707, 3),
  ('sierpc', 'Budmat Materiały Budowlane Sierpc', 'ul. Żeromskiego 26, 09-200 Sierpc', 'Sierpc', '+48 24 275 81 44', 52.85559, 19.640404, 4),
  ('wloclawek', 'Budmat Materiały Budowlane Włocławek', 'Al. Kazimierza Wielkiego 18, 87-800 Włocławek', 'Włocławek', '+48 510 197 166', 52.6479781, 19.1279786, 5);

-- ---------- karta wykonawcy: kod firmy do pokazania przy kasie ----------
create or replace function public.new_member_code() returns text language sql volatile set search_path = '' as $$
  select 'BM' || lpad((floor(random() * 100000000))::bigint::text, 8, '0')
$$;
revoke execute on function public.new_member_code() from public, anon, authenticated;
alter table public.companies add column member_code text unique default public.new_member_code();
update public.companies set member_code = public.new_member_code() where member_code is null;
alter table public.companies alter column member_code set not null;

-- ---------- nagrody ----------
create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text,
  points_cost integer not null check (points_cost > 0),
  is_active boolean not null default true,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);
create type public.redemption_status as enum ('pending','approved','delivered','rejected');
create table public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  reward_id uuid references public.rewards(id) on delete set null,
  reward_title text not null,
  points integer not null check (points > 0),
  status public.redemption_status not null default 'pending',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.reward_redemptions(company_id, created_at desc);
alter table public.rewards enable row level security;
alter table public.reward_redemptions enable row level security;
create policy rewards_read on public.rewards for select using ((select auth.uid()) is not null and (is_active or public.is_admin()));
create policy rewards_admin on public.rewards for all using (public.is_admin()) with check (public.is_admin());
create policy redemptions_read on public.reward_redemptions for select using (company_id = public.my_company() or public.is_admin());
grant select on public.rewards, public.reward_redemptions to authenticated;
grant insert, update, delete on public.rewards to authenticated;
grant all on public.rewards, public.reward_redemptions to service_role;

-- Wymiana punktów: atomowo sprawdza saldo, odejmuje punkty i zapisuje historię.
create or replace function public.redeem_reward(p_reward uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_company uuid := public.my_company(); r rewards; v_points int; v_id uuid;
begin
  if v_company is null then raise exception 'Nagrody są dla firm w programie Razem więcej'; end if;
  if not public.has_perm('points.view') then raise exception 'Brak uprawnień do wymiany punktów'; end if;
  select * into r from rewards where id = p_reward and is_active;
  if r.id is null then raise exception 'Ta nagroda jest niedostępna'; end if;
  select points into v_points from companies where id = v_company for update;
  if v_points < r.points_cost then raise exception 'Za mało punktów na tę nagrodę'; end if;
  update companies set points = points - r.points_cost where id = v_company;
  insert into points_ledger (company_id, user_id, amount, reason) values (v_company, auth.uid(), -r.points_cost, 'Nagroda: ' || r.title);
  insert into reward_redemptions (company_id, user_id, reward_id, reward_title, points) values (v_company, auth.uid(), r.id, r.title, r.points_cost) returning id into v_id;
  insert into notifications (user_id, title, body, link)
    select p.id, 'Nowa wymiana punktów', r.title || ' (' || r.points_cost || ' pkt)', '/rewards' from profiles p where p.role = 'admin' and p.status = 'active';
  return v_id;
end $$;
revoke execute on function public.redeem_reward(uuid) from public, anon;
grant execute on function public.redeem_reward(uuid) to authenticated;

-- Decyzja Budmatu: odrzucenie zwraca punkty.
create or replace function public.set_redemption_status(p_id uuid, p_status public.redemption_status, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x reward_redemptions;
begin
  if not public.is_admin() then raise exception 'Wymiany obsługuje administrator'; end if;
  select * into x from reward_redemptions where id = p_id for update;
  if x.id is null then raise exception 'Nie ma takiej wymiany'; end if;
  if x.status in ('delivered','rejected') then raise exception 'Ta wymiana jest już zamknięta'; end if;
  if p_status = 'rejected' then
    update companies set points = points + x.points where id = x.company_id;
    insert into points_ledger (company_id, user_id, amount, reason) values (x.company_id, x.user_id, x.points, 'Zwrot punktów: ' || x.reward_title);
  end if;
  update reward_redemptions set status = p_status, note = coalesce(p_note, note), updated_at = now() where id = p_id;
  if x.user_id is not null then
    insert into notifications (user_id, title, body, link) values (x.user_id,
      case p_status when 'approved' then 'Nagroda przyjęta do realizacji' when 'delivered' then 'Nagroda wydana' else 'Wymiana odrzucona, punkty wróciły' end,
      x.reward_title || coalesce('. ' || p_note, ''), '/rewards');
  end if;
end $$;
revoke execute on function public.set_redemption_status(uuid, public.redemption_status, text) from public, anon;
grant execute on function public.set_redemption_status(uuid, public.redemption_status, text) to authenticated;

-- ---------- zamówienia i dostawy (zapis: Budmat / integracja przez klucz serwisowy) ----------
create type public.order_status as enum ('received','processing','ready','shipping','delivered','cancelled');
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  number text not null,
  status public.order_status not null default 'received',
  branch_id text references public.branches(id) on delete set null,
  delivery_address text,
  planned_date date,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, number)
);
create index on public.orders(company_id, created_at desc);
create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  created_at timestamptz not null default now()
);
create index on public.order_events(order_id, created_at);
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
create policy orders_read on public.orders for select using (company_id = public.my_company() or public.is_admin());
create policy orders_admin on public.orders for all using (public.is_admin()) with check (public.is_admin());
create policy order_events_read on public.order_events for select using (exists (select 1 from public.orders o where o.id = order_id and (o.company_id = public.my_company() or public.is_admin())));
create policy order_events_admin on public.order_events for insert with check (public.is_admin());
grant select on public.orders, public.order_events to authenticated;
grant insert, update, delete on public.orders to authenticated;
grant insert on public.order_events to authenticated;
grant all on public.orders, public.order_events to service_role;
grant usage on all sequences in schema public to authenticated, service_role;

create or replace function public.order_status_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    new.updated_at := now();
    insert into order_events (order_id, status) values (new.id, new.status);
    insert into notifications (user_id, title, body, link)
      select p.id, 'Zamówienie ' || new.number,
        case new.status when 'received' then 'Przyjęliśmy zamówienie.' when 'processing' then 'Kompletujemy zamówienie.'
          when 'ready' then 'Zamówienie czeka na odbiór.' when 'shipping' then 'Zamówienie jest w drodze na budowę.'
          when 'delivered' then 'Zamówienie dostarczone.' else 'Zamówienie anulowane.' end,
        '/orders/' || new.id
      from profiles p where p.company_id = new.company_id and p.status = 'active';
  end if;
  return new;
end $$;
revoke execute on function public.order_status_log() from public, anon, authenticated;
create trigger orders_status_log after insert on public.orders for each row execute function public.order_status_log();
create trigger orders_status_log_upd before update on public.orders for each row execute function public.order_status_log();

-- ---------- reklamacje ----------
create type public.complaint_status as enum ('new','in_review','accepted','rejected','resolved');
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  product text not null check (char_length(product) between 2 and 200),
  document_no text,
  description text not null check (char_length(description) between 10 and 4000),
  status public.complaint_status not null default 'new',
  response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.complaints(user_id, created_at desc);
create table public.complaint_files (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  path text not null,
  mime text not null check (mime in ('image/jpeg','image/png','application/pdf')),
  size_bytes integer not null check (size_bytes <= 10485760)
);
alter table public.complaints enable row level security;
alter table public.complaint_files enable row level security;
create policy complaints_read on public.complaints for select using (user_id = (select auth.uid()) or (company_id is not null and company_id = public.my_company()) or public.is_admin());
create policy complaints_insert on public.complaints for insert with check (user_id = (select auth.uid()) and status = 'new' and response is null);
create policy complaints_admin on public.complaints for update using (public.is_admin()) with check (public.is_admin());
create policy complaint_files_read on public.complaint_files for select using (exists (select 1 from public.complaints c where c.id = complaint_id));
create policy complaint_files_insert on public.complaint_files for insert with check (exists (select 1 from public.complaints c where c.id = complaint_id and c.user_id = (select auth.uid())) and path like (select auth.uid())::text || '/%');
grant select, insert on public.complaints, public.complaint_files to authenticated;
grant update on public.complaints to authenticated;
grant all on public.complaints, public.complaint_files to service_role;

-- Firma i stan ustawia baza; zmiana stanu powiadamia zgłaszającego.
create or replace function public.complaint_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.company_id := public.my_company();
  elsif new.status is distinct from old.status or new.response is distinct from old.response then
    new.updated_at := now();
    if new.user_id is not null then
      insert into notifications (user_id, title, body, link) values (new.user_id, 'Reklamacja: ' || new.product,
        case new.status when 'in_review' then 'Rozpatrujemy reklamację.' when 'accepted' then 'Reklamacja uznana.'
          when 'rejected' then 'Reklamacja nieuznana.' when 'resolved' then 'Reklamacja zakończona.' else 'Reklamacja przyjęta.' end,
        '/complaints');
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.complaint_before() from public, anon, authenticated;
create trigger complaints_before_ins before insert on public.complaints for each row execute function public.complaint_before();
create trigger complaints_before_upd before update on public.complaints for each row execute function public.complaint_before();

create or replace function public.complaint_notify_admins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, title, body, link)
    select p.id, 'Nowa reklamacja', new.product, '/complaints' from profiles p where p.role = 'admin' and p.status = 'active';
  return new;
end $$;
revoke execute on function public.complaint_notify_admins() from public, anon, authenticated;
create trigger complaints_notify after insert on public.complaints for each row execute function public.complaint_notify_admins();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('complaints', 'complaints', false, 10485760, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do nothing;
create policy complaints_upload on storage.objects for insert with check (bucket_id = 'complaints' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy complaints_read_files on storage.objects for select using (bucket_id = 'complaints' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
