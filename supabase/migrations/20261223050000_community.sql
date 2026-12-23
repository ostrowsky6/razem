-- Społeczność: inwestorzy (klienci) pytają, wykonawcy odpowiadają.
-- Wymogi Apple 1.2 / Google UGC: zgłaszanie wpisów, blokowanie autorów, moderacja, ukrywanie po zgłoszeniach.

-- Autor zapisany przy wpisie (imię i rola), żeby lista nie musiała czytać cudzych profili.
alter table public.questions add column author_name text, add column author_role public.app_role;
alter table public.answers add column author_name text, add column author_role public.app_role;

create or replace function public.community_set_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.author_id := auth.uid();
  select full_name, role into new.author_name, new.author_role from public.profiles where id = auth.uid();
  new.is_hidden := false;
  return new;
end $$;
revoke execute on function public.community_set_author() from public, anon, authenticated;
create trigger questions_author before insert on public.questions for each row execute function public.community_set_author();
create trigger answers_author before insert on public.answers for each row execute function public.community_set_author();

-- Jedno zgłoszenie danego wpisu na osobę.
create unique index reports_one_per_question on public.reports(reporter_id, question_id) where question_id is not null;
create unique index reports_one_per_answer on public.reports(reporter_id, answer_id) where answer_id is not null;

-- Po zgłoszeniu: powiadom moderatorów; przy 3 zgłoszeniach ukryj wpis do decyzji moderatora.
create or replace function public.report_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.notifications (user_id, title, body, link)
  select p.id, 'Nowe zgłoszenie w społeczności', 'Wpis czeka na moderację.',
         '/community/' || coalesce(new.question_id, (select question_id from public.answers where id = new.answer_id))
  from public.profiles p where p.role in ('admin','moderator') and p.status = 'active';
  if new.question_id is not null then
    select count(*) into n from public.reports where question_id = new.question_id and status = 'new';
    if n >= 3 then update public.questions set is_hidden = true where id = new.question_id; end if;
  else
    select count(*) into n from public.reports where answer_id = new.answer_id and status = 'new';
    if n >= 3 then update public.answers set is_hidden = true where id = new.answer_id; end if;
  end if;
  return new;
end $$;
revoke execute on function public.report_after_insert() from public, anon, authenticated;
create trigger reports_after_insert after insert on public.reports for each row execute function public.report_after_insert();

-- Zapis na konferencję odbywa się na zewnętrznej stronie.
alter table public.events add column registration_url text check (registration_url is null or registration_url ~ '^https://'),
  add column date_label text;

-- Autor widzi swoje ukryte wpisy (żeby wiedział, że czekają na moderację).
create policy questions_own_read on public.questions for select using (author_id = (select auth.uid()));
create policy answers_own_read on public.answers for select using (author_id = (select auth.uid()));

-- Usunięcie konta: wpisy zostają bez imienia autora, zdjęcia (wiersze) znikają; pliki usuwa funkcja delete-account.
create or replace function public.community_forget_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.questions set author_name = 'Użytkownik usunięty', author_role = null where author_id = old.id;
  update public.answers set author_name = 'Użytkownik usunięty', author_role = null where author_id = old.id;
  delete from public.attachments where path like old.id::text || '/%';
  return old;
end $$;
revoke execute on function public.community_forget_author() from public, anon, authenticated;
create trigger profiles_forget_author before delete on public.profiles for each row execute function public.community_forget_author();
