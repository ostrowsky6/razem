'use client';
/** Dane wersji webowej: Supabase (RLS w bazie) albo tryb demonstracyjny bez kluczy. */
import { conference2027, emptyAccountDetails, type ConferenceData, normalizeNip, validateAccountDetails, type AccountDetails } from '@budmat/core';
import type { Role } from '@budmat/theme';

import { browserSupabase } from '@/lib/supabase-browser';

export type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const sb = () => browserSupabase();
export function errText(m?: string) {
  const t = (m ?? '').toLowerCase();
  if (t.includes('za mało punktów')) return 'Za mało punktów na tę nagrodę.';
  if (t.includes('row-level') || t.includes('permission')) return 'Nie masz uprawnień do tej czynności.';
  if (t.includes('duplicate')) return 'To już zostało zapisane.';
  if (t.includes('check constraint')) return 'Uzupełnij wymagane pola.';
  if (t.includes('fetch') || t.includes('abort') || t.includes('network')) return 'Brak połączenia z internetem.';
  return 'Coś poszło nie tak. Spróbuj ponownie.';
}
const fail = (m?: string) => ({ ok: false as const, error: errText(m) });
const NO_COMPANY = '00000000-0000-0000-0000-000000000000';
/** Id własnej firmy. Admin widzi w RLS wszystkie firmy, więc widoki „moje” filtrują po tym id. */
async function myCompanyId(): Promise<string> {
  const c = sb();
  if (!c) return NO_COMPANY;
  const { data } = await c.rpc('my_company');
  return (data as string | null) ?? NO_COMPANY;
}
async function myUserId(): Promise<string> {
  const c = sb();
  if (!c) return NO_COMPANY;
  const { data } = await c.auth.getSession();
  return data.session?.user.id ?? NO_COMPANY;
}
const day = (d: number) => new Date(Date.now() + d * 864e5).toISOString();

// ---------- konferencja ----------
export type EventData = ConferenceData;
export const demoEvent: EventData = conference2027;
export async function getEvent(): Promise<EventData> {
  const c = sb();
  if (!c) return demoEvent;
  const { data: e } = await c.from('events').select('title, venue, description, date_label, starts_at, registration_url, agenda_items(starts_at, title, description, sort)')
    .eq('is_published', true).order('starts_at', { ascending: true, nullsFirst: false }).limit(1).maybeSingle();
  if (!e) return demoEvent;
  const items = ((e.agenda_items ?? []) as { starts_at: string; title: string; description: string | null; sort: number }[]).sort((a, z) => a.sort - z.sort);
  return {
    title: e.title, venue: e.venue ?? '', description: e.description ?? '', registrationUrl: e.registration_url, startsAt: e.starts_at,
    date: e.date_label ?? (e.starts_at ? new Date(e.starts_at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Termin wkrótce'),
    agenda: items.map((a) => ({ time: a.starts_at.slice(0, 5), title: a.title, description: a.description })),
  };
}

// ---------- program ----------
export type Warranty = { id: string; product: string; doc: string; status: 'pending' | 'active' | 'rejected'; until: string | null };
export type Program = { points: number; lastAward: number; memberCode: string; warranties: Warranty[] };
const demoProgram: Program = {
  points: 1240, lastAward: 120, memberCode: 'BM00012345',
  warranties: [
    { id: '1', product: 'Blachodachówka modułowa', doc: 'FV/12/2026/123', until: '05.12.2036', status: 'active' },
    { id: '2', product: 'System rynnowy', doc: 'FV/10/2026/087', until: '14.10.2031', status: 'active' },
    { id: '3', product: 'Panele elewacyjne', doc: 'FV/11/2026/101', until: null, status: 'pending' },
  ],
};
export async function getProgram(): Promise<Res<Program>> {
  const c = sb();
  if (!c) return { ok: true, data: demoProgram };
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const cid = await myCompanyId();
  const [co, l, w] = await Promise.all([
    c.from('companies').select('points, member_code').eq('id', cid).maybeSingle(),
    c.from('points_ledger').select('amount').eq('company_id', cid).gt('amount', 0).gte('created_at', since),
    c.from('warranties').select('id, product, document_no, status, valid_until').eq('company_id', cid).order('created_at', { ascending: false }),
  ]);
  if (co.error || w.error) return fail(co.error?.message ?? w.error?.message);
  return {
    ok: true,
    data: {
      points: co.data?.points ?? 0, memberCode: co.data?.member_code ?? '',
      lastAward: (l.data ?? []).reduce((s, r) => s + r.amount, 0),
      warranties: (w.data ?? []).map((r) => ({ id: r.id, product: r.product, doc: r.document_no, status: r.status, until: r.valid_until ? new Date(r.valid_until).toLocaleDateString('pl-PL') : null })),
    },
  };
}

async function upload(bucket: string, path: string, file: File) {
  const c = sb()!;
  if (file.size > 10 * 1024 * 1024) return null;
  const mime = file.type === 'image/png' ? 'image/png' : file.type === 'application/pdf' ? 'application/pdf' : 'image/jpeg';
  const { error } = await c.storage.from(bucket).upload(path, file, { contentType: mime, upsert: false });
  return error ? null : { path, mime, size: file.size };
}
const ext = (f: File) => (f.type === 'image/png' ? 'png' : f.type === 'application/pdf' ? 'pdf' : 'jpg');

export async function submitWarranty(i: { product: string; documentNo: string; purchaseDate: string }, file: File | null, uid: string): Promise<Res<null>> {
  if (i.product.trim().length < 2) return { ok: false, error: 'Wpisz nazwę produktu.' };
  if (i.documentNo.trim().length < 3) return { ok: false, error: 'Wpisz numer faktury lub paragonu.' };
  if (!file) return { ok: false, error: 'Dodaj zdjęcie lub PDF faktury.' };
  const c = sb();
  if (!c) { demoProgram.warranties.unshift({ id: `w${Date.now()}`, product: i.product.trim(), doc: i.documentNo.trim(), status: 'pending', until: null }); return { ok: true, data: null }; }
  const { data: co } = await c.from('companies').select('id').eq('id', await myCompanyId()).maybeSingle();
  if (!co) return { ok: false, error: 'Gwarancje rejestrują firmy w programie Razem więcej.' };
  const up = await upload('warranties', `${co.id}/${Date.now()}.${ext(file)}`, file);
  const { error } = await c.from('warranties').insert({ company_id: co.id, submitted_by: uid, product: i.product.trim(), document_no: i.documentNo.trim(), purchase_date: i.purchaseDate || null, file_path: up?.path ?? null });
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- społeczność ----------
export type Entry = { id: string; body: string; authorId: string | null; authorName: string; authorRole: Role | null; createdAt: string; isHidden: boolean };
export type Question = Entry & { answersCount: number; photoPaths: string[]; answers?: Entry[] };
export type Filter = 'wszystkie' | 'otwarte' | 'moje';
export const roleLabel = (r: Role | null) => (r === 'klient' ? 'Inwestor' : r === 'wykonawca' || r === 'dyrektor' || r === 'pracownik' ? 'Wykonawca' : r === 'dystrybutor' ? 'Dystrybutor' : r === 'admin' || r === 'moderator' ? 'Budmat' : 'Użytkownik');
export const canAnswer = (r?: Role | null) => !!r && ['wykonawca', 'dyrektor', 'dystrybutor', 'moderator', 'admin'].includes(r);
export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'przed chwilą';
  if (s < 3600) return `${Math.floor(s / 60)} min temu`;
  if (s < 86400) return `${Math.floor(s / 3600)} godz. temu`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'wczoraj' : d < 30 ? `${d} dni temu` : new Date(iso).toLocaleDateString('pl-PL');
}

const demoQ: Question[] = [
  { id: 'q1', body: 'Jaki minimalny spadek dachu jest potrzebny pod blachodachówkę modułową?', authorId: 'd1', authorName: 'Tomasz K.', authorRole: 'klient', createdAt: day(-0.01), isHidden: false, answersCount: 0, photoPaths: [], answers: [] },
  { id: 'q2', body: 'Jak uszczelnić dach wokół komina na blachodachówce modułowej?', authorId: 'd2', authorName: 'Marek W.', authorRole: 'klient', createdAt: day(-0.1), isHidden: false, answersCount: 1, photoPaths: [],
    answers: [{ id: 'a1', body: 'Najlepiej użyć obróbki kominowej z kołnierzem i taśmy uszczelniającej. Wyślij zdjęcie z bliska, doradzę dokładniej.', authorId: 'd3', authorName: 'Piotr S.', authorRole: 'wykonawca', createdAt: day(-0.05), isHidden: false }] },
  { id: 'q3', body: 'Czy faktura wystarczy do zgłoszenia gwarancji na system rynnowy?', authorId: 'd4', authorName: 'Ewa N.', authorRole: 'klient', createdAt: day(-1), isHidden: false, answersCount: 1, photoPaths: [],
    answers: [{ id: 'a2', body: 'Tak, wystarczy faktura z Budmat. Zgłosisz ją w zakładce Program.', authorId: 'b1', authorName: 'Doradca Budmat', authorRole: 'moderator', createdAt: day(-0.9), isHidden: false }] },
];
const demoBlocked = new Set<string>();
const QSEL = 'id, body, author_id, author_name, author_role, created_at, is_hidden, attachments(path), answers(id, body, author_id, author_name, author_role, created_at, is_hidden)';
type Row = { id: string; body: string; author_id: string | null; author_name: string | null; author_role: Role | null; created_at: string; is_hidden: boolean };
const toEntry = (r: Row): Entry => ({ id: r.id, body: r.body, authorId: r.author_id, authorName: r.author_name ?? 'Użytkownik', authorRole: r.author_role, createdAt: r.created_at, isHidden: r.is_hidden });

export async function listQuestions(filter: Filter, uid: string | null): Promise<Res<Question[]>> {
  const c = sb();
  let list: Question[];
  if (!c) list = demoQ.filter((q) => !q.authorId || !demoBlocked.has(q.authorId)).map((q) => ({ ...q, answers: q.answers?.filter((a) => !a.authorId || !demoBlocked.has(a.authorId)) }));
  else {
    let q = c.from('questions').select(QSEL).order('created_at', { ascending: false }).limit(100);
    if (filter === 'moje' && uid) q = q.eq('author_id', uid);
    const { data, error } = await q;
    if (error) return fail(error.message);
    list = (data as (Row & { attachments?: { path: string }[]; answers?: Row[] })[]).map((r) => {
      const answers = (r.answers ?? []).map(toEntry).sort((a, z) => a.createdAt.localeCompare(z.createdAt));
      return { ...toEntry(r), answers, answersCount: answers.length, photoPaths: (r.attachments ?? []).map((a) => a.path) };
    });
  }
  if (filter === 'otwarte') list = list.filter((q) => (q.answers?.length ?? q.answersCount) === 0);
  if (filter === 'moje') list = list.filter((q) => q.authorId === uid);
  return { ok: true, data: list };
}

export async function photoUrls(paths: string[]): Promise<string[]> {
  const c = sb();
  if (!c || !paths.length) return [];
  const { data } = await c.storage.from('community').createSignedUrls(paths, 3600);
  return (data ?? []).map((s) => s.signedUrl).filter(Boolean) as string[];
}

export async function askQuestion(body: string, files: File[], me: { id: string; fullName: string; role: Role }): Promise<Res<string>> {
  const text = body.trim();
  if (text.length < 10) return { ok: false, error: 'Opisz problem trochę dokładniej (co najmniej 10 znaków).' };
  const c = sb();
  if (!c) { const id = `q${Date.now()}`; demoQ.unshift({ id, body: text, authorId: me.id, authorName: me.fullName, authorRole: me.role, createdAt: new Date().toISOString(), isHidden: false, answersCount: 0, photoPaths: [], answers: [] }); return { ok: true, data: id }; }
  const { data, error } = await c.from('questions').insert({ body: text }).select('id').single();
  if (error) return fail(error.message);
  for (const [i, f] of files.slice(0, 3).entries()) {
    const up = await upload('community', `${me.id}/${data.id}-${i}.${ext(f)}`, f);
    if (up) await c.from('attachments').insert({ question_id: data.id, path: up.path, mime: up.mime, size_bytes: up.size });
  }
  return { ok: true, data: data.id };
}

export async function answerQuestion(qid: string, body: string, me: { id: string; fullName: string; role: Role }): Promise<Res<null>> {
  const text = body.trim();
  if (text.length < 2) return { ok: false, error: 'Wpisz odpowiedź.' };
  const c = sb();
  if (!c) { const q = demoQ.find((x) => x.id === qid); q?.answers?.push({ id: `a${Date.now()}`, body: text, authorId: me.id, authorName: me.fullName, authorRole: me.role, createdAt: new Date().toISOString(), isHidden: false }); if (q) q.answersCount++; return { ok: true, data: null }; }
  const { error } = await c.from('answers').insert({ question_id: qid, body: text });
  return error ? fail(error.message) : { ok: true, data: null };
}

export type ReportReason = 'spam' | 'offensive' | 'false_info' | 'privacy' | 'other';
export async function report(target: { questionId?: string; answerId?: string }, reason: ReportReason, uid: string): Promise<Res<null>> {
  const c = sb();
  if (!c) return { ok: true, data: null };
  const { error } = await c.from('reports').insert({ reporter_id: uid, question_id: target.questionId ?? null, answer_id: target.answerId ?? null, reason });
  return error ? fail(error.message) : { ok: true, data: null };
}
export async function block(blockedId: string, uid: string): Promise<Res<null>> {
  const c = sb();
  if (!c) { demoBlocked.add(blockedId); return { ok: true, data: null }; }
  const { error } = await c.from('user_blocks').insert({ blocker_id: uid, blocked_id: blockedId });
  return error && !error.message.includes('duplicate') ? fail(error.message) : { ok: true, data: null };
}
export async function removeEntry(kind: 'question' | 'answer', id: string): Promise<Res<null>> {
  const c = sb();
  if (!c) { if (kind === 'question') { const i = demoQ.findIndex((q) => q.id === id); if (i >= 0) demoQ.splice(i, 1); } else demoQ.forEach((q) => { q.answers = q.answers?.filter((a) => a.id !== id); q.answersCount = q.answers?.length ?? 0; }); return { ok: true, data: null }; }
  const { error } = await c.from(kind === 'question' ? 'questions' : 'answers').delete().eq('id', id);
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- zamówienia ----------
export type OrderStatus = 'received' | 'processing' | 'ready' | 'shipping' | 'delivered' | 'cancelled';
export type Order = { id: string; number: string; status: OrderStatus; summary: string | null; plannedDate: string | null; deliveryAddress: string | null; branchName: string | null; updatedAt: string; events: { status: OrderStatus; at: string; note: string | null }[] };
export const orderLabel: Record<OrderStatus, string> = { received: 'Przyjęte', processing: 'W realizacji', ready: 'Do odbioru', shipping: 'W drodze', delivered: 'Dostarczone', cancelled: 'Anulowane' };
export const orderSteps: OrderStatus[] = ['received', 'processing', 'shipping', 'delivered'];
const demoOrders: Order[] = [
  { id: 'o1', number: 'ZAM/2026/12/014', status: 'shipping', summary: 'Blachodachówka modułowa, 120 m², obróbki i wkręty', plannedDate: day(1).slice(0, 10), deliveryAddress: 'Budowa: ul. Leśna 4, Gostynin', branchName: 'Gostynin', updatedAt: day(-0.1),
    events: [{ status: 'received', at: day(-3), note: null }, { status: 'processing', at: day(-2), note: null }, { status: 'shipping', at: day(-0.1), note: 'Kierowca zadzwoni 30 minut przed przyjazdem.' }] },
  { id: 'o2', number: 'ZAM/2026/12/009', status: 'delivered', summary: 'System rynnowy 125/90, 24 mb', plannedDate: day(-6).slice(0, 10), deliveryAddress: 'Odbiór w oddziale', branchName: 'Sierpc', updatedAt: day(-6),
    events: [{ status: 'received', at: day(-9), note: null }, { status: 'processing', at: day(-8), note: null }, { status: 'delivered', at: day(-6), note: null }] },
];
export async function listOrders(): Promise<Res<Order[]>> {
  const c = sb();
  if (!c) return { ok: true, data: demoOrders };
  const { data, error } = await c.from('orders').select('id, number, status, summary, planned_date, delivery_address, updated_at, branches(city), order_events(status, note, created_at)').eq('company_id', await myCompanyId()).order('updated_at', { ascending: false }).limit(50);
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((o) => {
    const b = o.branches as unknown as { city: string } | { city: string }[] | null;
    const ev = ((o.order_events ?? []) as { status: OrderStatus; note: string | null; created_at: string }[]).sort((a, z) => a.created_at.localeCompare(z.created_at));
    return { id: o.id, number: o.number, status: o.status, summary: o.summary, plannedDate: o.planned_date, deliveryAddress: o.delivery_address, branchName: (Array.isArray(b) ? b[0]?.city : b?.city) ?? null, updatedAt: o.updated_at, events: ev.map((e) => ({ status: e.status, at: e.created_at, note: e.note })) };
  }) };
}

// ---------- nagrody ----------
export type Reward = { id: string; title: string; description: string | null; pointsCost: number };
export type Redemption = { id: string; rewardTitle: string; points: number; status: 'pending' | 'approved' | 'delivered' | 'rejected'; createdAt: string; note: string | null };
const demoRewards: Reward[] = [
  { id: 'r1', title: 'Kurtka robocza Budmat', description: 'Przykładowa nagroda: ocieplana kurtka z logo programu.', pointsCost: 800 },
  { id: 'r2', title: 'Zestaw narzędzi dekarskich', description: 'Przykładowa nagroda: nożyce, zaginarka, młotek dekarski.', pointsCost: 1500 },
  { id: 'r3', title: 'Bon 500 zł na materiały', description: 'Przykładowa nagroda: do wykorzystania w oddziałach Budmat.', pointsCost: 4000 },
];
const demoRedemptions: Redemption[] = [];
export async function listRewards(): Promise<Res<{ rewards: Reward[]; redemptions: Redemption[]; points: number }>> {
  const c = sb();
  if (!c) return { ok: true, data: { rewards: demoRewards, redemptions: demoRedemptions, points: demoProgram.points } };
  const cid = await myCompanyId();
  const [r, x, co] = await Promise.all([
    c.from('rewards').select('id, title, description, points_cost').eq('is_active', true).order('sort').order('points_cost'),
    c.from('reward_redemptions').select('id, reward_title, points, status, note, created_at').eq('company_id', cid).order('created_at', { ascending: false }),
    c.from('companies').select('points').eq('id', cid).maybeSingle(),
  ]);
  if (r.error) return fail(r.error.message);
  return { ok: true, data: {
    rewards: (r.data ?? []).map((w) => ({ id: w.id, title: w.title, description: w.description, pointsCost: w.points_cost })),
    redemptions: (x.data ?? []).map((w) => ({ id: w.id, rewardTitle: w.reward_title, points: w.points, status: w.status, note: w.note, createdAt: w.created_at })),
    points: co.data?.points ?? 0,
  } };
}
export async function redeem(w: Reward): Promise<Res<null>> {
  const c = sb();
  if (!c) {
    if (demoProgram.points < w.pointsCost) return { ok: false, error: 'Za mało punktów na tę nagrodę.' };
    demoProgram.points -= w.pointsCost;
    demoRedemptions.unshift({ id: `x${Date.now()}`, rewardTitle: w.title, points: w.pointsCost, status: 'pending', createdAt: new Date().toISOString(), note: null });
    return { ok: true, data: null };
  }
  const { error } = await c.rpc('redeem_reward', { p_reward: w.id });
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- reklamacje ----------
export type ComplaintStatus = 'new' | 'in_review' | 'accepted' | 'rejected' | 'resolved';
export type Complaint = { id: string; product: string; documentNo: string | null; description: string; status: ComplaintStatus; response: string | null; createdAt: string; photos: number };
export const complaintLabel: Record<ComplaintStatus, string> = { new: 'Przyjęta', in_review: 'Rozpatrywana', accepted: 'Uznana', rejected: 'Nieuznana', resolved: 'Zakończona' };
const demoComplaints: Complaint[] = [];
export async function listComplaints(): Promise<Res<Complaint[]>> {
  const c = sb();
  if (!c) return { ok: true, data: demoComplaints };
  const [uid, cid] = await Promise.all([myUserId(), myCompanyId()]);
  const { data, error } = await c.from('complaints').select('id, product, document_no, description, status, response, created_at, complaint_files(id)').or(`user_id.eq.${uid},company_id.eq.${cid}`).order('created_at', { ascending: false });
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((x) => ({ id: x.id, product: x.product, documentNo: x.document_no, description: x.description, status: x.status, response: x.response, createdAt: x.created_at, photos: (x.complaint_files ?? []).length })) };
}
export async function createComplaint(i: { product: string; documentNo: string; description: string }, files: File[], uid: string): Promise<Res<null>> {
  if (i.product.trim().length < 2) return { ok: false, error: 'Wpisz nazwę produktu.' };
  if (i.description.trim().length < 10) return { ok: false, error: 'Opisz problem (co najmniej 10 znaków).' };
  const c = sb();
  if (!c) { demoComplaints.unshift({ id: `c${Date.now()}`, product: i.product.trim(), documentNo: i.documentNo.trim() || null, description: i.description.trim(), status: 'new', response: null, createdAt: new Date().toISOString(), photos: files.length }); return { ok: true, data: null }; }
  const { data, error } = await c.from('complaints').insert({ user_id: uid, product: i.product.trim(), document_no: i.documentNo.trim() || null, description: i.description.trim() }).select('id').single();
  if (error) return fail(error.message);
  for (const [k, f] of files.slice(0, 3).entries()) {
    const up = await upload('complaints', `${uid}/${data.id}-${k}.${ext(f)}`, f);
    if (up) await c.from('complaint_files').insert({ complaint_id: data.id, path: up.path, mime: up.mime, size_bytes: up.size });
  }
  return { ok: true, data: null };
}

// ---------- oddziały ----------
export type Branch = { id: string; name: string; address: string; city: string; phone: string | null; lat: number | null; lng: number | null; hours: string | null };
export const demoBranches: Branch[] = [
  { id: 'plock', name: 'Budmat Płock (siedziba)', address: 'ul. Otolińska 25, 09-407 Płock', city: 'Płock', phone: '+48 502 197 197', lat: null, lng: null, hours: null },
  { id: 'boryszewo', name: 'Budmat Materiały Budowlane Nowe Boryszewo', address: 'Nowe Boryszewo 88, 09-442 Rogozino', city: 'Nowe Boryszewo', phone: '+48 24 262 57 53', lat: 52.552882, lng: 19.743026, hours: null },
  { id: 'gostynin', name: 'Budmat Materiały Budowlane Gostynin', address: 'ul. Płocka 25, 09-500 Gostynin', city: 'Gostynin', phone: '+48 24 235 76 46', lat: 52.436341, lng: 19.467707, hours: null },
  { id: 'sierpc', name: 'Budmat Materiały Budowlane Sierpc', address: 'ul. Żeromskiego 26, 09-200 Sierpc', city: 'Sierpc', phone: '+48 24 275 81 44', lat: 52.85559, lng: 19.640404, hours: null },
  { id: 'wloclawek', name: 'Budmat Materiały Budowlane Włocławek', address: 'Al. Kazimierza Wielkiego 18, 87-800 Włocławek', city: 'Włocławek', phone: '+48 510 197 166', lat: 52.6479781, lng: 19.1279786, hours: null },
];
export async function listBranches(): Promise<Branch[]> {
  const c = sb();
  if (!c) return demoBranches;
  const { data } = await c.from('branches').select('id, name, address, city, phone, lat, lng, hours').order('sort');
  return (data as Branch[] | null)?.length ? (data as Branch[]) : demoBranches;
}

// ---------- konto ----------
export async function getMarketing(uid: string): Promise<boolean> {
  const c = sb();
  if (!c) return false;
  const { data } = await c.from('consents').select('marketing').eq('user_id', uid).maybeSingle();
  return !!data?.marketing;
}
export async function setMarketing(uid: string, v: boolean): Promise<Res<null>> {
  const c = sb();
  if (!c) return { ok: true, data: null };
  const { error } = await c.from('consents').update({ marketing: v, updated_at: new Date().toISOString() }).eq('user_id', uid);
  return error ? fail(error.message) : { ok: true, data: null };
}
export async function updateFullName(uid: string, fullName: string): Promise<Res<null>> {
  if (fullName.trim().length < 2) return { ok: false, error: 'Wpisz imię i nazwisko.' };
  const c = sb();
  if (!c) return { ok: true, data: null };
  const { error } = await c.from('profiles').update({ full_name: fullName.trim() }).eq('id', uid);
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- dane adresowe konta ----------
const DEMO_DETAILS = 'bm-web-details';
export { emptyAccountDetails as emptyDetails, validateAccountDetails as validateDetails };
const orNull = (v: string) => (v.trim() ? v.trim() : null);
export type { AccountDetails };
export async function getDetails(uid: string): Promise<AccountDetails> {
  const c = sb();
  if (!c) { try { return { ...emptyAccountDetails, ...JSON.parse(localStorage.getItem(DEMO_DETAILS) ?? '{}') }; } catch { return emptyAccountDetails; } }
  const { data } = await c.from('account_details').select('phone, street, postal_code, city, invoice_name, nip').eq('user_id', uid).maybeSingle();
  if (!data) return emptyAccountDetails;
  return { phone: data.phone ?? '', street: data.street ?? '', postalCode: data.postal_code ?? '', city: data.city ?? '', invoiceName: data.invoice_name ?? '', nip: data.nip ?? '' };
}
export async function saveDetails(uid: string, d: AccountDetails): Promise<Res<null>> {
  const c = sb();
  const nip = normalizeNip(d.nip);
  if (!c) { try { localStorage.setItem(DEMO_DETAILS, JSON.stringify({ ...d, nip })); } catch {} return { ok: true, data: null }; }
  const { error } = await c.from('account_details').upsert({
    user_id: uid, phone: orNull(d.phone), street: orNull(d.street), postal_code: orNull(d.postalCode), city: orNull(d.city), invoice_name: orNull(d.invoiceName), nip: orNull(nip),
  });
  return error ? fail(error.message) : { ok: true, data: null };
}
