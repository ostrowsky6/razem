-- Zatwierdzenie wniosku do programu nie może obniżyć roli: admin, moderator, dyrektor zachowują swoją.
-- Rolę „wykonawca” dostaje tylko konto prywatne (klient); pozostałe role zostają bez zmian.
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
    update profiles set company_id = v_company,
      role = case when role = 'klient' then 'wykonawca'::app_role else role end
    where id = a.user_id;
  end if;
  update program_applications set status = case when p_approve then 'approved'::application_status else 'rejected'::application_status end,
    decided_by = auth.uid(), decided_at = now(), decision_reason = p_reason where id = p_id;
  insert into notifications (user_id, title, body, link) values (a.user_id,
    case when p_approve then 'Witamy w programie Razem więcej' else 'Wniosek o dołączenie odrzucony' end,
    case when p_approve then a.company_name || ' jest już w programie. Zbieraj punkty za zakupy.' else coalesce('Powód: ' || p_reason, 'Skontaktuj się z Budmat, żeby poznać szczegóły.') end,
    '/program');
end $$;
revoke execute on function public.decide_program_application(uuid, boolean, text) from public, anon;
grant execute on function public.decide_program_application(uuid, boolean, text) to authenticated;
