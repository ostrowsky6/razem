-- Konto dla recenzentów App Store i Google Play.
-- 1. Supabase → Authentication → Add user: e-mail recenzja@budmat.com, mocne hasło, „Auto confirm user”.
-- 2. Uruchom ten skrypt w SQL Editor (jako właściciel bazy). Nie wpisuj tu hasła.
-- Recenzent zobaczy pełny program: firmę, punkty i gwarancje. Dane są fikcyjne.
do $$
declare
  v_email text := 'recenzja@budmat.com';
  v_uid uuid;
  v_company uuid;
begin
  select id into v_uid from auth.users where email = v_email;
  if v_uid is null then raise exception 'Najpierw utwórz użytkownika % w Authentication', v_email; end if;

  insert into public.companies (name, nip, points) values ('Firma testowa recenzji', '9876543210', 1240)
  on conflict (nip) do update set name = excluded.name
  returning id into v_company;

  update public.profiles set full_name = 'Recenzent Aplikacji', role = 'wykonawca', company_id = v_company, status = 'active'
  where id = v_uid;

  delete from public.program_applications where user_id = v_uid;

  if not exists (select 1 from public.warranties where company_id = v_company) then
    insert into public.warranties (company_id, submitted_by, product, document_no, purchase_date, status, valid_until) values
      (v_company, v_uid, 'Blachodachówka modułowa', 'FV/12/2026/123', '2026-12-05', 'active', '2036-12-05'),
      (v_company, v_uid, 'System rynnowy', 'FV/10/2026/087', '2026-10-14', 'active', '2031-10-14'),
      (v_company, v_uid, 'Panele elewacyjne', 'FV/11/2026/101', '2026-11-20', 'pending', null);
    insert into public.points_ledger (company_id, user_id, amount, reason) values (v_company, v_uid, 120, 'Zakupy: FV/12/2026/123');
  end if;

  if not exists (select 1 from public.orders where company_id = v_company) then
    insert into public.orders (company_id, number, summary, branch_id, delivery_address, planned_date)
      values (v_company, 'ZAM/2026/12/014', 'Blachodachówka modułowa, 120 m², obróbki i wkręty', 'gostynin', 'Budowa: ul. Leśna 4, Gostynin', current_date + 1);
    update public.orders set status = 'processing' where company_id = v_company and number = 'ZAM/2026/12/014';
    update public.orders set status = 'shipping' where company_id = v_company and number = 'ZAM/2026/12/014';
    insert into public.orders (company_id, number, summary, branch_id, delivery_address, planned_date)
      values (v_company, 'ZAM/2026/12/009', 'System rynnowy 125/90, 24 mb', 'sierpc', 'Odbiór w oddziale', current_date - 6);
    update public.orders set status = 'delivered' where company_id = v_company and number = 'ZAM/2026/12/009';
  end if;
end $$;
