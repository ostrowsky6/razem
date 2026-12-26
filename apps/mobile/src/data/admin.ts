import type { Role } from '@budmat/theme';

import { demoAdmin } from '@/data/demoAdmin';
import { supabase } from '@/lib/supabase';

/** Panel administratora. Każde działanie sprawdza baza (is_admin w RLS i funkcjach), UI tylko je wywołuje. */

export type Res<T> = { ok: true; data: T } | { ok: false; error: string };
function fail(m?: string): { ok: false; error: string } {
  const t = (m ?? '').toLowerCase();
  if (t.includes('tylko administrator') || t.includes('row-level') || t.includes('permission')) return { ok: false, error: 'Ta funkcja jest tylko dla administratora.' };
  if (t.includes('ujemnych')) return { ok: false, error: 'Firma nie może mieć ujemnych punktów.' };
  if (t.includes('podaj powód')) return { ok: false, error: 'Podaj powód.' };
  if (t.includes('datę ważności')) return { ok: false, error: 'Podaj datę ważności gwarancji.' };
  if (t.includes('już rozpatrzon') || t.includes('już zamknięta')) return { ok: false, error: 'Ta sprawa jest już zamknięta.' };
  if (t.includes('network') || t.includes('fetch') || t.includes('abort')) return { ok: false, error: 'Brak połączenia z internetem. Sprawdź zasięg i spróbuj ponownie.' };
  return { ok: false, error: 'Coś poszło nie tak. Spróbuj ponownie.' };
}
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

// ---------- podsumowanie ----------
export type Overview = { applications: number; warranties: number; redemptions: number; reports: number; complaints: number; members: number; users: number };
export async function getOverview(): Promise<Res<Overview>> {
  if (!supabase) return demoAdmin.overview();
  const head = { count: 'exact' as const, head: true };
  const [a, w, r, rp, c, u] = await Promise.all([
    supabase.from('program_applications').select('id', head).eq('status', 'pending'),
    supabase.from('warranties').select('id', head).eq('status', 'pending'),
    supabase.from('reward_redemptions').select('id', head).in('status', ['pending', 'approved']),
    supabase.from('reports').select('id', head).eq('status', 'new'),
    supabase.from('complaints').select('id', head).in('status', ['new', 'in_review']),
    supabase.rpc('admin_users'),
  ]);
  const err = a.error ?? w.error ?? r.error ?? rp.error ?? c.error ?? u.error;
  if (err) return fail(err.message);
  const users = (u.data ?? []) as AdminUser[];
  return { ok: true, data: {
    applications: a.count ?? 0, warranties: w.count ?? 0, redemptions: r.count ?? 0, reports: rp.count ?? 0, complaints: c.count ?? 0,
    users: users.length, members: new Set(users.filter((x) => x.company_id).map((x) => x.company_id)).size,
  } };
}

// ---------- konta i firmy ----------
export type AdminUser = {
  id: string; email: string; full_name: string; role: Role; status: 'active' | 'invited' | 'pending' | 'blocked';
  company_id: string | null; company_name: string | null; company_nip: string | null; points: number | null; member_code: string | null;
  created_at: string; last_sign_in_at: string | null;
};
export async function listUsers(): Promise<Res<AdminUser[]>> {
  if (!supabase) return demoAdmin.users();
  const { data, error } = await supabase.rpc('admin_users');
  return error ? fail(error.message) : { ok: true, data: (data ?? []) as AdminUser[] };
}
export async function setUserRole(id: string, role: Role): Promise<Res<null>> {
  if (!supabase) return demoAdmin.setRole(id, role);
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}
export async function setUserBlocked(id: string, blocked: boolean): Promise<Res<null>> {
  if (!supabase) return demoAdmin.setBlocked(id, blocked);
  const { error } = await supabase.from('profiles').update({ status: blocked ? 'blocked' : 'active' }).eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}
export type UserDetails = { phone: string | null; street: string | null; postal_code: string | null; city: string | null; invoice_name: string | null; nip: string | null } | null;
export async function getUserDetails(id: string): Promise<UserDetails> {
  if (!supabase) return demoAdmin.details(id);
  const { data } = await supabase.from('account_details').select('phone, street, postal_code, city, invoice_name, nip').eq('user_id', id).maybeSingle();
  return data;
}

export type LedgerRow = { id: number; amount: number; reason: string; created_at: string };
export type CompanyFull = { id: string; name: string; nip: string | null; points: number; member_code: string | null; ledger: LedgerRow[] };
export async function getCompany(id: string): Promise<Res<CompanyFull>> {
  if (!supabase) return demoAdmin.company(id);
  const [c, l] = await Promise.all([
    supabase.from('companies').select('id, name, nip, points, member_code').eq('id', id).single(),
    supabase.from('points_ledger').select('id, amount, reason, created_at').eq('company_id', id).order('created_at', { ascending: false }).limit(50),
  ]);
  if (c.error) return fail(c.error.message);
  return { ok: true, data: { ...c.data, ledger: (l.data ?? []) as LedgerRow[] } };
}
export async function renameCompany(id: string, name: string): Promise<Res<null>> {
  if (name.trim().length < 2) return { ok: false, error: 'Wpisz nazwę firmy.' };
  if (!supabase) return demoAdmin.rename(id, name);
  const { error } = await supabase.from('companies').update({ name: name.trim() }).eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}
export async function addPoints(companyId: string, amount: number, reason: string): Promise<Res<number>> {
  if (!Number.isInteger(amount) || amount === 0) return { ok: false, error: 'Wpisz liczbę punktów, np. 250 albo -100.' };
  if (reason.trim().length < 3) return { ok: false, error: 'Podaj powód, np. numer faktury.' };
  if (!supabase) return demoAdmin.addPoints(companyId, amount, reason);
  const { data, error } = await supabase.rpc('admin_add_points', { p_company: companyId, p_amount: amount, p_reason: reason.trim() });
  return error ? fail(error.message) : { ok: true, data: data as number };
}

// ---------- wnioski do programu ----------
export type Application = { id: string; company_name: string; nip: string; created_at: string; user: { full_name: string } | null };
export async function listApplications(): Promise<Res<Application[]>> {
  if (!supabase) return demoAdmin.applications();
  const { data, error } = await supabase.from('program_applications').select('id, company_name, nip, created_at, user:profiles!program_applications_user_id_fkey(full_name)')
    .eq('status', 'pending').order('created_at');
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((a) => ({ ...a, user: one(a.user as never) })) as Application[] };
}
export async function decideApplication(id: string, approve: boolean, reason?: string): Promise<Res<null>> {
  if (!supabase) return demoAdmin.decideApplication(id);
  const { error } = await supabase.rpc('decide_program_application', { p_id: id, p_approve: approve, p_reason: reason ?? null });
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- gwarancje ----------
export type AdminWarranty = {
  id: string; product: string; document_no: string; purchase_date: string | null; status: 'pending' | 'active' | 'rejected';
  valid_until: string | null; file_path: string | null; decision_note: string | null; created_at: string;
  company: { name: string } | null; submitter: { full_name: string } | null;
};
export async function listWarranties(status: 'pending' | 'done'): Promise<Res<AdminWarranty[]>> {
  if (!supabase) return demoAdmin.warranties(status);
  let q = supabase.from('warranties').select('id, product, document_no, purchase_date, status, valid_until, file_path, decision_note, created_at, company:companies(name), submitter:profiles!warranties_submitted_by_fkey(full_name)')
    .order('created_at', { ascending: status === 'pending' }).limit(100);
  q = status === 'pending' ? q.eq('status', 'pending') : q.neq('status', 'pending');
  const { data, error } = await q;
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((w) => ({ ...w, company: one(w.company as never), submitter: one(w.submitter as never) })) as AdminWarranty[] };
}
export async function warrantyFileUrl(path: string): Promise<string | null> {
  if (!supabase) return demoAdmin.warrantyUrl();
  const { data } = await supabase.storage.from('warranties').createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}
export async function decideWarranty(id: string, approve: boolean, opts: { validUntil?: string; note?: string; points?: number }): Promise<Res<null>> {
  if (approve && !/^\d{4}-\d{2}-\d{2}$/.test(opts.validUntil ?? '')) return { ok: false, error: 'Podaj datę ważności w formacie RRRR-MM-DD.' };
  if (!approve && (opts.note ?? '').trim().length < 3) return { ok: false, error: 'Napisz, dlaczego odrzucasz gwarancję.' };
  if (!supabase) return demoAdmin.decideWarranty(id, approve, opts);
  const { error } = await supabase.rpc('decide_warranty', { p_id: id, p_approve: approve, p_valid_until: approve ? opts.validUntil : null, p_note: opts.note?.trim() || null, p_points: opts.points ?? 0 });
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- nagrody ----------
export type AdminRedemption = { id: string; reward_title: string; points: number; status: 'pending' | 'approved' | 'delivered' | 'rejected'; note: string | null; created_at: string; company: { name: string } | null; user: { full_name: string } | null };
export async function listRedemptions(open: boolean): Promise<Res<AdminRedemption[]>> {
  if (!supabase) return demoAdmin.redemptions(open);
  const q = supabase.from('reward_redemptions').select('id, reward_title, points, status, note, created_at, company:companies(name), user:profiles(full_name)').order('created_at', { ascending: open }).limit(100);
  const { data, error } = await (open ? q.in('status', ['pending', 'approved']) : q.in('status', ['delivered', 'rejected']));
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((x) => ({ ...x, company: one(x.company as never), user: one(x.user as never) })) as AdminRedemption[] };
}
export async function setRedemption(id: string, status: AdminRedemption['status'], note?: string): Promise<Res<null>> {
  if (!supabase) return demoAdmin.setRedemption(id, status, note);
  const { error } = await supabase.rpc('set_redemption_status', { p_id: id, p_status: status, p_note: note?.trim() || null });
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- społeczność ----------
export type AdminReport = {
  id: string; reason: 'spam' | 'offensive' | 'false_info' | 'privacy' | 'other'; created_at: string;
  question: { id: string; body: string; author_name: string | null; is_hidden: boolean } | null;
  answer: { id: string; body: string; author_name: string | null; is_hidden: boolean; question_id: string } | null;
};
export async function listReports(): Promise<Res<AdminReport[]>> {
  if (!supabase) return demoAdmin.reports();
  const { data, error } = await supabase.from('reports')
    .select('id, reason, created_at, question:questions(id, body, author_name, is_hidden), answer:answers(id, body, author_name, is_hidden, question_id)')
    .eq('status', 'new').order('created_at');
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((r) => ({ ...r, question: one(r.question as never), answer: one(r.answer as never) })) as AdminReport[] };
}
/** remove = ukryj wpis i zamknij zgłoszenia; dismiss = wpis zostaje; restore = odkryj wpis. */
export async function moderate(r: AdminReport, action: 'remove' | 'dismiss' | 'restore', uid: string): Promise<Res<null>> {
  if (!supabase) return demoAdmin.moderate(r, action);
  const table = r.answer ? 'answers' : 'questions';
  const target = r.answer?.id ?? r.question?.id;
  if (!target) return { ok: false, error: 'Wpis został już usunięty.' };
  if (action !== 'dismiss') {
    const { error } = await supabase.from(table).update({ is_hidden: action === 'remove' }).eq('id', target);
    if (error) return fail(error.message);
  }
  const col = r.answer ? 'answer_id' : 'question_id';
  const { error } = await supabase.from('reports').update({ status: action === 'remove' ? 'removed' : 'dismissed', resolved_by: uid, resolved_at: new Date().toISOString() }).eq(col, target).eq('status', 'new');
  return error ? fail(error.message) : { ok: true, data: null };
}
export type AdminQuestion = { id: string; body: string; author_name: string | null; author_role: Role | null; is_hidden: boolean; created_at: string; answers: { count: number }[] };
export async function listAllQuestions(): Promise<Res<AdminQuestion[]>> {
  if (!supabase) return demoAdmin.questions();
  const { data, error } = await supabase.from('questions').select('id, body, author_name, author_role, is_hidden, created_at, answers(count)').order('created_at', { ascending: false }).limit(200);
  return error ? fail(error.message) : { ok: true, data: (data ?? []) as AdminQuestion[] };
}
export async function setQuestionHidden(id: string, hidden: boolean): Promise<Res<null>> {
  if (!supabase) return demoAdmin.setHidden(id, hidden);
  const { error } = await supabase.from('questions').update({ is_hidden: hidden }).eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- reklamacje ----------
export type ComplaintStatus = 'new' | 'in_review' | 'accepted' | 'rejected' | 'resolved';
export type AdminComplaint = { id: string; product: string; document_no: string | null; description: string; status: ComplaintStatus; response: string | null; created_at: string; company: { name: string } | null; user: { full_name: string } | null; files: { path: string }[] };
export async function listComplaints(open: boolean): Promise<Res<AdminComplaint[]>> {
  if (!supabase) return demoAdmin.complaints(open);
  const q = supabase.from('complaints').select('id, product, document_no, description, status, response, created_at, company:companies(name), user:profiles(full_name), files:complaint_files(path)').order('created_at', { ascending: open }).limit(100);
  const { data, error } = await (open ? q.in('status', ['new', 'in_review']) : q.in('status', ['accepted', 'rejected', 'resolved']));
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((x) => ({ ...x, company: one(x.company as never), user: one(x.user as never) })) as AdminComplaint[] };
}
export async function complaintFileUrls(paths: string[]): Promise<string[]> {
  if (!supabase || !paths.length) return [];
  const { data } = await supabase.storage.from('complaints').createSignedUrls(paths, 600);
  return (data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[];
}
export async function updateComplaint(id: string, status: ComplaintStatus, response: string): Promise<Res<null>> {
  if (!supabase) return demoAdmin.updateComplaint(id, status, response);
  const { error } = await supabase.from('complaints').update({ status, response: response.trim() || null }).eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}
