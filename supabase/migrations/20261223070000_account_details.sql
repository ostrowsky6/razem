-- Dane adresowe i opcjonalny NIP do konta (ustawienia konta). Osobna tabela, bo profile
-- czytają też inni z firmy; adres widzi tylko właściciel i administrator.
create table public.account_details (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text check (phone is null or phone ~ '^\+?[0-9 ]{9,16}$'),
  street text check (street is null or char_length(street) between 2 and 120),
  postal_code text check (postal_code is null or postal_code ~ '^[0-9]{2}-[0-9]{3}$'),
  city text check (city is null or char_length(city) between 2 and 80),
  invoice_name text check (invoice_name is null or char_length(invoice_name) between 2 and 160),
  nip text check (nip is null or nip ~ '^[0-9]{10}$'),
  updated_at timestamptz not null default now()
);
create trigger account_details_touch before update on public.account_details for each row execute function public.touch_updated_at();

alter table public.account_details enable row level security;
create policy account_details_select on public.account_details for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy account_details_insert on public.account_details for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy account_details_update on public.account_details for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
create policy account_details_delete on public.account_details for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.account_details to authenticated;
grant all on public.account_details to service_role;
