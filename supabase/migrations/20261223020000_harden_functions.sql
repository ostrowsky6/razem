-- Porządki po przeglądzie bezpieczeństwa Supabase (linter 0011, 0028, 0029).

-- Funkcje wyzwalaczy nie są do wywoływania przez API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;
revoke execute on function public.leave_before_insert() from public, anon, authenticated;
revoke execute on function public.leave_before_update() from public, anon, authenticated;
revoke execute on function public.leave_notify() from public, anon, authenticated;
revoke execute on function public.answer_notify() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
alter function public.touch_updated_at() set search_path = '';

-- Wniosek i decyzja tylko dla zalogowanych (domyślne uprawnienia Supabase dają też anon).
revoke execute on function public.apply_to_program(text, text) from anon;
revoke execute on function public.decide_program_application(uuid, boolean, text) from anon;

-- Funkcje my_role, my_company, is_admin, has_perm zostają wykonywalne: używają ich polityki RLS
-- (także dla niezalogowanych przy czytaniu agendy). Zwracają tylko dane o samym wywołującym.

-- Imiona autorów w społeczności widzą tylko zalogowani.
revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;
