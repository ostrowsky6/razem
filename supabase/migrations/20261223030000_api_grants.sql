-- Jawne uprawnienia do Data API (nowe projekty Supabase nie nadają ich automatycznie).
-- Grant decyduje, czy rola w ogóle dotknie tabeli; które wiersze, decyduje RLS.

-- Funkcje używane przez polityki RLS (zwracają tylko dane o wywołującym).
grant execute on function public.my_role(), public.my_company(), public.is_admin(), public.has_perm(text) to anon, authenticated;
grant execute on function public.apply_to_program(text, text), public.decide_program_application(uuid, boolean, text) to authenticated;

-- Niezalogowani: tylko opublikowana konferencja.
grant select on public.events, public.agenda_items to anon;

-- Zalogowani.
grant select on public.companies, public.permissions to authenticated;
grant select, update on public.profiles, public.notifications to authenticated;
grant select, insert, update, delete on public.role_permissions, public.user_permission_overrides,
  public.events, public.agenda_items, public.questions, public.answers, public.push_tokens to authenticated;
grant select, insert, delete on public.event_registrations, public.user_blocks to authenticated;
grant select, insert on public.points_ledger, public.attachments to authenticated;
grant select, insert, update on public.warranties, public.reports, public.leave_requests, public.consents to authenticated;
grant select, update on public.program_applications to authenticated;
grant insert, update, delete on public.companies to authenticated; -- tylko admin (RLS companies_admin)
grant select on public.public_profiles to authenticated;
grant usage on all sequences in schema public to authenticated;

-- Kod serwerowy (Edge Functions z kluczem serwisowym).
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
