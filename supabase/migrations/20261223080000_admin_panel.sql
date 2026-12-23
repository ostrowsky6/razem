-- Panel administratora w aplikacji: wszystkie konta, punkty, gwarancje, nagrody.
-- Każda funkcja sprawdza is_admin() w bazie; UI tylko je wywołuje.

-- 1. Lista kont z e-mailem (e-mail jest w auth.users, niedostępnym dla API).
create or replace function public.admin_users()
returns table (id uuid, email text, full_name text, role public.app_role, status public.account_status,
  company_id uuid, company_name text, company_nip text, points integer, member_code text,
  created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Tylko administrator'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.status, p.company_id, c.name, c.nip, c.points, c.member_code, p.created_at, u.last_sign_in_at
    from profiles p join auth.users u on u.id = p.id left join companies c on c.id = p.company_id
    order by p.created_at desc;
end $$;
revoke execute on function public.admin_users() from public, anon;
grant execute on function public.admin_users() to authenticated;

-- 2. Ręczne dopisanie lub odjęcie punktów firmie (np. za fakturę spoza integracji).
create or replace function public.admin_add_points(p_company uuid, p_amount integer, p_reason text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_points integer;
begin
  if not public.is_admin() then raise exception 'Tylko administrator'; end if;
  if p_amount = 0 or abs(p_amount) > 1000000 then raise exception 'Nieprawidłowa liczba punktów'; end if;
  if coalesce(char_length(trim(p_reason)), 0) < 3 then raise exception 'Podaj powód'; end if;
  update companies set points = points + p_amount where id = p_company returning points into v_points;
  if v_points is null then raise exception 'Nie ma takiej firmy'; end if;
  if v_points < 0 then raise exception 'Firma nie może mieć ujemnych punktów'; end if;
  insert into points_ledger (company_id, user_id, amount, reason) values (p_company, auth.uid(), p_amount, trim(p_reason));
  insert into notifications (user_id, title, body, link)
    select p.id, case when p_amount > 0 then 'Dopisaliśmy ' || p_amount || ' pkt' else 'Odjęliśmy ' || abs(p_amount) || ' pkt' end, trim(p_reason), '/program'
    from profiles p where p.company_id = p_company and p.status = 'active';
  return v_points;
end $$;
revoke execute on function public.admin_add_points(uuid, integer, text) from public, anon;
grant execute on function public.admin_add_points(uuid, integer, text) to authenticated;

-- 3. Decyzja o gwarancji na podstawie przesłanego dokumentu (+ opcjonalnie punkty za zakup).
alter table public.warranties add column if not exists decision_note text check (char_length(decision_note) <= 1000);
alter table public.warranties add column if not exists decided_at timestamptz;

create or replace function public.decide_warranty(p_id uuid, p_approve boolean, p_valid_until date default null, p_note text default null, p_points integer default 0)
returns void language plpgsql security definer set search_path = public as $$
declare w warranties;
begin
  if not public.is_admin() then raise exception 'Tylko administrator'; end if;
  select * into w from warranties where id = p_id for update;
  if w.id is null then raise exception 'Nie ma takiej gwarancji'; end if;
  if w.status <> 'pending' then raise exception 'Ta gwarancja jest już rozpatrzona'; end if;
  if p_approve and p_valid_until is null then raise exception 'Podaj datę ważności gwarancji'; end if;
  if not p_approve and coalesce(char_length(trim(p_note)), 0) < 3 then raise exception 'Podaj powód odrzucenia'; end if;
  if coalesce(p_points, 0) < 0 or coalesce(p_points, 0) > 100000 then raise exception 'Nieprawidłowa liczba punktów'; end if;
  update warranties set status = case when p_approve then 'active'::warranty_status else 'rejected'::warranty_status end,
    valid_until = case when p_approve then p_valid_until else null end, decision_note = nullif(trim(p_note), ''), decided_at = now()
  where id = p_id;
  if p_approve and coalesce(p_points, 0) > 0 then
    update companies set points = points + p_points where id = w.company_id;
    insert into points_ledger (company_id, user_id, amount, reason) values (w.company_id, auth.uid(), p_points, 'Gwarancja: ' || w.product);
  end if;
  if w.submitted_by is not null then
    insert into notifications (user_id, title, body, link) values (w.submitted_by,
      case when p_approve then 'Gwarancja zatwierdzona' else 'Gwarancja odrzucona' end,
      w.product || case when p_approve then ', ważna do ' || to_char(p_valid_until, 'DD.MM.YYYY') || case when p_points > 0 then '. +' || p_points || ' pkt' else '' end
        else '. ' || trim(p_note) end, '/program');
  end if;
end $$;
revoke execute on function public.decide_warranty(uuid, boolean, date, text, integer) from public, anon;
grant execute on function public.decide_warranty(uuid, boolean, date, text, integer) to authenticated;

-- 4. Nagrody: „zatwierdzona” = gotowa do odbioru; czytelne powiadomienie dla wykonawcy.
create or replace function public.set_redemption_status(p_id uuid, p_status public.redemption_status, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare x reward_redemptions;
begin
  if not public.is_admin() then raise exception 'Wymiany obsługuje administrator'; end if;
  select * into x from reward_redemptions where id = p_id for update;
  if x.id is null then raise exception 'Nie ma takiej wymiany'; end if;
  if x.status in ('delivered','rejected') then raise exception 'Ta wymiana jest już zamknięta'; end if;
  if p_status = x.status then return; end if;
  if p_status = 'rejected' then
    update companies set points = points + x.points where id = x.company_id;
    insert into points_ledger (company_id, user_id, amount, reason) values (x.company_id, x.user_id, x.points, 'Zwrot punktów: ' || x.reward_title);
  end if;
  update reward_redemptions set status = p_status, note = coalesce(nullif(trim(p_note), ''), note), updated_at = now() where id = p_id;
  if x.user_id is not null then
    insert into notifications (user_id, title, body, link) values (x.user_id,
      case p_status when 'approved' then 'Nagroda gotowa do odbioru' when 'delivered' then 'Nagroda wydana' else 'Wymiana odrzucona, punkty wróciły' end,
      x.reward_title || coalesce('. ' || nullif(trim(p_note), ''), ''), '/rewards');
  end if;
end $$;
revoke execute on function public.set_redemption_status(uuid, public.redemption_status, text) from public, anon;
grant execute on function public.set_redemption_status(uuid, public.redemption_status, text) to authenticated;

-- 5. Powiadomienia dla administratorów o nowych sprawach do obsłużenia.
create or replace function public.notify_admins_new() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_title text; v_body text;
begin
  if tg_table_name = 'warranties' then
    v_title := 'Nowa gwarancja do weryfikacji'; v_body := new.product;
  elsif tg_table_name = 'program_applications' then
    v_title := 'Nowy wniosek do programu'; v_body := new.company_name;
  else
    v_title := 'Nowe zgłoszenie w społeczności'; v_body := 'Wpis do sprawdzenia w ciągu 24 h';
  end if;
  insert into notifications (user_id, title, body, link)
    select p.id, v_title, v_body, '/admin' from profiles p where p.role = 'admin' and p.status = 'active';
  return new;
end $$;
revoke execute on function public.notify_admins_new() from public, anon, authenticated;
drop trigger if exists warranties_notify_admins on public.warranties;
create trigger warranties_notify_admins after insert on public.warranties for each row execute function public.notify_admins_new();
drop trigger if exists applications_notify_admins on public.program_applications;
create trigger applications_notify_admins after insert on public.program_applications for each row execute function public.notify_admins_new();
drop trigger if exists reports_notify_admins on public.reports;
create trigger reports_notify_admins after insert on public.reports for each row execute function public.notify_admins_new();
