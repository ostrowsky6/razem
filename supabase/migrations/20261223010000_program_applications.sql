-- Wnioski o dołączenie do programu Razem więcej.
-- Firma rejestruje się jako klient i składa wniosek; administrator zatwierdza:
-- wtedy powstaje firma, a użytkownik dostaje rolę Wykonawca.

create type public.application_status as enum ('pending','approved','rejected');

create table public.program_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_name text not null check (char_length(company_name) between 2 and 200),
  nip text not null check (nip ~ '^\d{10}$'),
  status public.application_status not null default 'pending',
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  decision_reason text check (char_length(decision_reason) <= 1000),
  created_at timestamptz not null default now()
);
-- jeden otwarty wniosek na osobę
create unique index program_applications_one_pending on public.program_applications(user_id) where status = 'pending';

alter table public.program_applications enable row level security;
create policy apps_read on public.program_applications for select using (user_id = auth.uid() or public.is_admin());
create policy apps_admin on public.program_applications for update using (public.is_admin()) with check (public.is_admin());

-- Złożenie wniosku przez zalogowanego użytkownika (bez firmy i nie w trakcie innego wniosku).
create or replace function public.apply_to_program(p_company_name text, p_nip text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_nip text := regexp_replace(coalesce(p_nip,''), '^PL|[\s-]', '', 'gi');
begin
  if auth.uid() is null then raise exception 'Zaloguj się, żeby dołączyć do programu'; end if;
  if exists (select 1 from profiles where id = auth.uid() and company_id is not null) then
    raise exception 'Twoje konto jest już w programie';
  end if;
  insert into program_applications (user_id, company_name, nip)
  values (auth.uid(), trim(p_company_name), v_nip) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.apply_to_program(text, text) from public;
grant execute on function public.apply_to_program(text, text) to authenticated;

-- Decyzja administratora.
create or replace function public.decide_program_application(p_id uuid, p_approve boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare a program_applications; v_company uuid;
begin
  if not public.is_admin() then raise exception 'Wnioski zatwierdza administrator'; end if;
  select * into a from program_applications where id = p_id for update;
  if a.id is null then raise exception 'Nie ma takiego wniosku'; end if;
  if a.status <> 'pending' then raise exception 'Ten wniosek ma już decyzję'; end if;
  if p_approve then
    insert into companies (name, nip) values (a.company_name, a.nip)
      on conflict (nip) do update set name = companies.name returning id into v_company;
    update profiles set company_id = v_company, role = 'wykonawca' where id = a.user_id;
  end if;
  update program_applications set status = case when p_approve then 'approved'::application_status else 'rejected'::application_status end,
    decided_by = auth.uid(), decided_at = now(), decision_reason = p_reason where id = p_id;
  insert into notifications (user_id, title, body, link) values (a.user_id,
    case when p_approve then 'Witamy w programie Razem więcej' else 'Wniosek o dołączenie odrzucony' end,
    case when p_approve then a.company_name || ' jest już w programie. Zbieraj punkty za zakupy.' else coalesce('Powód: ' || p_reason, 'Skontaktuj się z Budmat, żeby poznać szczegóły.') end,
    '/program');
end $$;
revoke all on function public.decide_program_application(uuid, boolean, text) from public;
grant execute on function public.decide_program_application(uuid, boolean, text) to authenticated;

-- Rejestracja jako firma: metadane z formularza (account_type = 'firma') od razu tworzą wniosek.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(m->>'full_name',''), split_part(new.email,'@',1)));
  insert into public.consents (user_id, marketing) values (new.id, coalesce((m->>'marketing')::boolean, false));
  if m->>'account_type' = 'firma' and coalesce(m->>'nip','') ~ '^\d{10}$' and char_length(coalesce(m->>'company_name','')) >= 2 then
    insert into public.program_applications (user_id, company_name, nip) values (new.id, m->>'company_name', m->>'nip');
  end if;
  return new;
end $$;
