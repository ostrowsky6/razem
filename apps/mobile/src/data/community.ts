import type { Role } from '@budmat/theme';

import { supabase } from '@/lib/supabase';

/** Społeczność: inwestorzy pytają, wykonawcy odpowiadają. Uprawnienia sprawdza baza (RLS). */

export type Entry = {
  id: string;
  body: string;
  authorId: string | null;
  authorName: string;
  authorRole: Role | null;
  createdAt: string;
  isHidden: boolean;
};
export type Question = Entry & { answersCount: number; photoPaths: string[] };
export type Answer = Entry;
export type QuestionDetail = Question & { answers: Answer[]; photoUrls: string[] };
export type Filter = 'wszystkie' | 'otwarte' | 'moje';
export type ReportReason = 'spam' | 'offensive' | 'false_info' | 'privacy' | 'other';
export type Photo = { uri: string; mimeType?: string | null; fileSize?: number | null };

type Res<T> = { ok: true; data: T } | { ok: false; error: string };

/** Rola widoczna przy wpisie. Klient detaliczny w społeczności to inwestor. */
export const communityRoleLabel = (r: Role | null): string =>
  r === 'klient' ? 'Inwestor' : r === 'wykonawca' ? 'Wykonawca' : r === 'dystrybutor' ? 'Dystrybutor' : r === 'moderator' || r === 'admin' ? 'Budmat' : r === 'dyrektor' ? 'Wykonawca' : r === 'pracownik' ? 'Wykonawca' : 'Użytkownik';

/** Kto może odpowiadać (to samo sprawdza uprawnienie community.answer w bazie). */
export const canAnswer = (r: Role | null | undefined) => !!r && ['wykonawca', 'dyrektor', 'dystrybutor', 'moderator', 'admin'].includes(r);

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'przed chwilą';
  if (s < 3600) return `${Math.floor(s / 60)} min temu`;
  if (s < 86400) return `${Math.floor(s / 3600)} godz. temu`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'wczoraj' : d < 30 ? `${d} dni temu` : new Date(iso).toLocaleDateString('pl-PL');
}

const plErr = (m?: string) => {
  const t = (m ?? '').toLowerCase();
  if (t.includes('row-level') || t.includes('permission')) return 'Nie masz uprawnień do tej czynności.';
  if (t.includes('duplicate') && t.includes('report')) return 'Ten wpis już zgłosiłeś.';
  if (t.includes('check constraint') && t.includes('body')) return 'Wpis jest za krótki albo za długi.';
  if (t.includes('network') || t.includes('fetch') || t.includes('abort')) return 'Brak połączenia z internetem. Sprawdź zasięg i spróbuj ponownie.';
  return 'Coś poszło nie tak. Spróbuj ponownie.';
};

// ---------- tryb demonstracyjny ----------
const now = Date.now();
const demo: { questions: Question[]; answers: Record<string, Answer[]>; blocked: Set<string>; reported: Set<string> } = {
  questions: [
    { id: 'q1', body: 'Jaki minimalny spadek dachu jest potrzebny pod blachodachówkę modułową?', authorId: 'demo-tomasz', authorName: 'Tomasz K.', authorRole: 'klient', createdAt: new Date(now - 15 * 60e3).toISOString(), isHidden: false, answersCount: 0, photoPaths: [] },
    { id: 'q2', body: 'Jak wykończyć dach przy kominie? Zostały mi szczeliny przy obróbce.', authorId: 'demo-marek', authorName: 'Marek W.', authorRole: 'klient', createdAt: new Date(now - 2 * 3600e3).toISOString(), isHidden: false, answersCount: 1, photoPaths: [] },
  ],
  answers: {
    q2: [{ id: 'a1', body: 'Przyda się obróbka kominowa z kołnierzem i taśmą uszczelniającą. Wyślij zdjęcie z bliska, doradzę dokładniej.', authorId: 'demo-piotr', authorName: 'Piotr S.', authorRole: 'wykonawca', createdAt: new Date(now - 3600e3).toISOString(), isHidden: false }],
  },
  blocked: new Set(),
  reported: new Set(),
};

// ---------- API ----------
const QSELECT = 'id, body, author_id, author_name, author_role, created_at, is_hidden, answers(count), attachments(path)';

type QRow = { id: string; body: string; author_id: string | null; author_name: string | null; author_role: Role | null; created_at: string; is_hidden: boolean; answers?: { count: number }[]; attachments?: { path: string }[] };
const toQuestion = (r: QRow): Question => ({
  id: r.id, body: r.body, authorId: r.author_id, authorName: r.author_name ?? 'Użytkownik', authorRole: r.author_role, createdAt: r.created_at, isHidden: r.is_hidden,
  answersCount: r.answers?.[0]?.count ?? 0, photoPaths: (r.attachments ?? []).map((a) => a.path),
});

export async function listQuestions(filter: Filter, uid: string | null): Promise<Res<Question[]>> {
  if (!supabase) {
    let q = demo.questions.filter((x) => !x.authorId || !demo.blocked.has(x.authorId));
    if (filter === 'otwarte') q = q.filter((x) => x.answersCount === 0);
    if (filter === 'moje') q = q.filter((x) => x.authorId === uid);
    return { ok: true, data: q };
  }
  let query = supabase.from('questions').select(QSELECT).order('created_at', { ascending: false }).limit(100);
  if (filter === 'moje' && uid) query = query.eq('author_id', uid);
  const { data, error } = await query;
  if (error) return { ok: false, error: plErr(error.message) };
  let list = (data as QRow[]).map(toQuestion);
  if (filter === 'otwarte') list = list.filter((x) => x.answersCount === 0);
  if (filter !== 'moje') list = list.filter((x) => !x.isHidden || x.authorId === uid);
  return { ok: true, data: list };
}

export async function getQuestion(id: string): Promise<Res<QuestionDetail>> {
  if (!supabase) {
    const q = demo.questions.find((x) => x.id === id);
    if (!q) return { ok: false, error: 'Nie ma takiego pytania.' };
    const answers = (demo.answers[id] ?? []).filter((a) => !a.authorId || !demo.blocked.has(a.authorId));
    return { ok: true, data: { ...q, answers, photoUrls: q.photoPaths } };
  }
  const { data, error } = await supabase.from('questions').select(QSELECT).eq('id', id).maybeSingle();
  if (error) return { ok: false, error: plErr(error.message) };
  if (!data) return { ok: false, error: 'Pytanie zostało usunięte albo ukryte.' };
  const q = toQuestion(data as QRow);
  const { data: a } = await supabase.from('answers').select('id, body, author_id, author_name, author_role, created_at, is_hidden').eq('question_id', id).order('created_at');
  let photoUrls: string[] = [];
  if (q.photoPaths.length) {
    const { data: signed } = await supabase.storage.from('community').createSignedUrls(q.photoPaths, 3600);
    photoUrls = (signed ?? []).map((s) => s.signedUrl).filter(Boolean) as string[];
  }
  const answers = ((a ?? []) as QRow[]).map((r) => ({ id: r.id, body: r.body, authorId: r.author_id, authorName: r.author_name ?? 'Użytkownik', authorRole: r.author_role, createdAt: r.created_at, isHidden: r.is_hidden }));
  return { ok: true, data: { ...q, answers, photoUrls } };
}

export async function askQuestion(body: string, photos: Photo[], me: { id: string; fullName: string; role: Role }): Promise<Res<string>> {
  const text = body.trim();
  if (text.length < 10) return { ok: false, error: 'Opisz problem trochę dokładniej (co najmniej 10 znaków).' };
  if (!supabase) {
    const id = `q${Date.now()}`;
    demo.questions.unshift({ id, body: text, authorId: me.id, authorName: me.fullName, authorRole: me.role, createdAt: new Date().toISOString(), isHidden: false, answersCount: 0, photoPaths: photos.map((p) => p.uri) });
    return { ok: true, data: id };
  }
  const { data, error } = await supabase.from('questions').insert({ body: text }).select('id').single();
  if (error) return { ok: false, error: plErr(error.message) };
  for (const [i, p] of photos.entries()) {
    const mime = p.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const path = `${me.id}/${data.id}-${i}.${mime === 'image/png' ? 'png' : 'jpg'}`;
    const buf = await (await fetch(p.uri)).arrayBuffer();
    if (buf.byteLength > 10 * 1024 * 1024) continue;
    const up = await supabase.storage.from('community').upload(path, buf, { contentType: mime, upsert: false });
    if (up.error) continue;
    await supabase.from('attachments').insert({ question_id: data.id, path, mime, size_bytes: buf.byteLength });
  }
  return { ok: true, data: data.id };
}

export async function answerQuestion(questionId: string, body: string, me: { id: string; fullName: string; role: Role }): Promise<Res<null>> {
  const text = body.trim();
  if (text.length < 2) return { ok: false, error: 'Wpisz odpowiedź.' };
  if (!supabase) {
    (demo.answers[questionId] ??= []).push({ id: `a${Date.now()}`, body: text, authorId: me.id, authorName: me.fullName, authorRole: me.role, createdAt: new Date().toISOString(), isHidden: false });
    const q = demo.questions.find((x) => x.id === questionId);
    if (q) q.answersCount += 1;
    return { ok: true, data: null };
  }
  const { error } = await supabase.from('answers').insert({ question_id: questionId, body: text });
  return error ? { ok: false, error: plErr(error.message) } : { ok: true, data: null };
}

export async function reportEntry(target: { questionId?: string; answerId?: string }, reason: ReportReason, uid: string): Promise<Res<null>> {
  if (!supabase) {
    const key = target.questionId ?? target.answerId!;
    if (demo.reported.has(key)) return { ok: false, error: 'Ten wpis już zgłosiłeś.' };
    demo.reported.add(key);
    return { ok: true, data: null };
  }
  const { error } = await supabase.from('reports').insert({ reporter_id: uid, question_id: target.questionId ?? null, answer_id: target.answerId ?? null, reason });
  return error ? { ok: false, error: plErr(error.message) } : { ok: true, data: null };
}

export async function blockUser(blockedId: string, uid: string): Promise<Res<null>> {
  if (!supabase) {
    demo.blocked.add(blockedId);
    return { ok: true, data: null };
  }
  const { error } = await supabase.from('user_blocks').insert({ blocker_id: uid, blocked_id: blockedId });
  return error && !error.message.includes('duplicate') ? { ok: false, error: plErr(error.message) } : { ok: true, data: null };
}

export async function deleteEntry(kind: 'question' | 'answer', id: string, questionId?: string): Promise<Res<null>> {
  if (!supabase) {
    if (kind === 'question') demo.questions = demo.questions.filter((q) => q.id !== id);
    else if (questionId) {
      demo.answers[questionId] = (demo.answers[questionId] ?? []).filter((a) => a.id !== id);
      const q = demo.questions.find((x) => x.id === questionId);
      if (q) q.answersCount = Math.max(0, q.answersCount - 1);
    }
    return { ok: true, data: null };
  }
  const { error } = await supabase.from(kind === 'question' ? 'questions' : 'answers').delete().eq('id', id);
  return error ? { ok: false, error: plErr(error.message) } : { ok: true, data: null };
}
