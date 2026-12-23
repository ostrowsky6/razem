import { invalidateProgram } from '@/data/useProgram';
import { myCompanyId, myUserId, supabase } from '@/lib/supabase';

/** Oddziały, karta wykonawcy, nagrody, zamówienia, reklamacje i gwarancje. Uprawnienia sprawdza baza (RLS). */

type Res<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (m?: string): { ok: false; error: string } => {
  const t = (m ?? '').toLowerCase();
  if (t.includes('za mało punktów')) return { ok: false, error: 'Za mało punktów na tę nagrodę.' };
  if (t.includes('niedostępna')) return { ok: false, error: 'Ta nagroda jest już niedostępna.' };
  if (t.includes('dla firm')) return { ok: false, error: 'Nagrody są dla firm w programie Razem więcej.' };
  if (t.includes('row-level') || t.includes('permission')) return { ok: false, error: 'Nie masz uprawnień do tej czynności.' };
  if (t.includes('check constraint')) return { ok: false, error: 'Uzupełnij pola: opis musi mieć co najmniej 10 znaków.' };
  if (t.includes('network') || t.includes('fetch') || t.includes('abort')) return { ok: false, error: 'Brak połączenia z internetem. Sprawdź zasięg i spróbuj ponownie.' };
  return { ok: false, error: 'Coś poszło nie tak. Spróbuj ponownie.' };
};
const day = (d: number) => new Date(Date.now() + d * 864e5).toISOString();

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
  if (!supabase) return demoBranches;
  const { data } = await supabase.from('branches').select('id, name, address, city, phone, lat, lng, hours').order('sort');
  return (data as Branch[] | null)?.length ? (data as Branch[]) : demoBranches;
}

/** Odległość w km (wzór haversine). */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// ---------- karta wykonawcy ----------
export async function getMemberCard(): Promise<{ code: string; company: string } | null> {
  if (!supabase) return { code: 'BM00012345', company: 'Firma Wykonawcza Kowalski' };
  const cid = await myCompanyId();
  const { data } = await supabase.from('companies').select('member_code, name').eq('id', cid).maybeSingle();
  return data ? { code: data.member_code, company: data.name } : null;
}

// ---------- nagrody ----------
export type Reward = { id: string; title: string; description: string | null; pointsCost: number };
export type Redemption = { id: string; rewardTitle: string; points: number; status: 'pending' | 'approved' | 'delivered' | 'rejected'; note: string | null; createdAt: string };

const demoRewardsState = {
  rewards: [
    { id: 'r1', title: 'Kurtka robocza Budmat', description: 'Ocieplana, z logo programu.', pointsCost: 800 },
    { id: 'r2', title: 'Zestaw narzędzi dekarskich', description: 'Nożyce, zaginarka, młotek dekarski.', pointsCost: 1500 },
    { id: 'r3', title: 'Bon 500 zł na materiały', description: 'Do wykorzystania w oddziałach Budmat.', pointsCost: 4000 },
  ] as Reward[],
  redemptions: [] as Redemption[],
  points: 1240,
};

export async function listRewards(): Promise<Res<{ rewards: Reward[]; redemptions: Redemption[]; points: number }>> {
  if (!supabase) return { ok: true, data: { ...demoRewardsState } };
  const cid = await myCompanyId();
  const [r, x, c] = await Promise.all([
    supabase.from('rewards').select('id, title, description, points_cost').eq('is_active', true).order('sort').order('points_cost'),
    supabase.from('reward_redemptions').select('id, reward_title, points, status, note, created_at').eq('company_id', cid).order('created_at', { ascending: false }),
    supabase.from('companies').select('points').eq('id', cid).maybeSingle(),
  ]);
  if (r.error) return fail(r.error.message);
  return {
    ok: true,
    data: {
      rewards: (r.data ?? []).map((w) => ({ id: w.id, title: w.title, description: w.description, pointsCost: w.points_cost })),
      redemptions: (x.data ?? []).map((w) => ({ id: w.id, rewardTitle: w.reward_title, points: w.points, status: w.status, note: w.note, createdAt: w.created_at })),
      points: c.data?.points ?? 0,
    },
  };
}

export async function redeemReward(reward: Reward): Promise<Res<null>> {
  if (!supabase) {
    if (demoRewardsState.points < reward.pointsCost) return { ok: false, error: 'Za mało punktów na tę nagrodę.' };
    demoRewardsState.points -= reward.pointsCost;
    demoRewardsState.redemptions.unshift({ id: `x${Date.now()}`, rewardTitle: reward.title, points: reward.pointsCost, status: 'pending', note: null, createdAt: new Date().toISOString() });
    return { ok: true, data: null };
  }
  const { error } = await supabase.rpc('redeem_reward', { p_reward: reward.id });
  if (!error) invalidateProgram();
  return error ? fail(error.message) : { ok: true, data: null };
}

// ---------- zamówienia ----------
export type OrderStatus = 'received' | 'processing' | 'ready' | 'shipping' | 'delivered' | 'cancelled';
export type Order = { id: string; number: string; status: OrderStatus; summary: string | null; plannedDate: string | null; deliveryAddress: string | null; branchName: string | null; updatedAt: string; events: { status: OrderStatus; at: string; note: string | null }[] };

export const orderStatusLabel: Record<OrderStatus, string> = {
  received: 'Przyjęte', processing: 'W realizacji', ready: 'Do odbioru', shipping: 'W drodze', delivered: 'Dostarczone', cancelled: 'Anulowane',
};
export const orderSteps: OrderStatus[] = ['received', 'processing', 'shipping', 'delivered'];

const demoOrders: Order[] = [
  { id: 'o1', number: 'ZAM/2026/12/014', status: 'shipping', summary: 'Blachodachówka modułowa, 120 m², obróbki i wkręty', plannedDate: day(1).slice(0, 10), deliveryAddress: 'Budowa: ul. Leśna 4, Gostynin', branchName: 'Gostynin', updatedAt: day(-0.1),
    events: [{ status: 'received', at: day(-3), note: null }, { status: 'processing', at: day(-2), note: null }, { status: 'shipping', at: day(-0.1), note: 'Kierowca zadzwoni 30 minut przed przyjazdem.' }] },
  { id: 'o2', number: 'ZAM/2026/12/009', status: 'delivered', summary: 'System rynnowy 125/90, 24 mb', plannedDate: day(-6).slice(0, 10), deliveryAddress: 'Odbiór w oddziale', branchName: 'Sierpc', updatedAt: day(-6),
    events: [{ status: 'received', at: day(-9), note: null }, { status: 'processing', at: day(-8), note: null }, { status: 'ready', at: day(-7), note: null }, { status: 'delivered', at: day(-6), note: null }] },
];

export async function listOrders(): Promise<Res<Order[]>> {
  if (!supabase) return { ok: true, data: demoOrders };
  const cid = await myCompanyId();
  const { data, error } = await supabase.from('orders')
    .select('id, number, status, summary, planned_date, delivery_address, updated_at, branches(city), order_events(status, note, created_at)')
    .eq('company_id', cid).order('updated_at', { ascending: false }).limit(50);
  if (error) return fail(error.message);
  return {
    ok: true,
    data: (data ?? []).map((o) => {
      const b = o.branches as unknown as { city: string } | { city: string }[] | null;
      const ev = ((o.order_events ?? []) as { status: OrderStatus; note: string | null; created_at: string }[]).sort((a, z) => a.created_at.localeCompare(z.created_at));
      return { id: o.id, number: o.number, status: o.status, summary: o.summary, plannedDate: o.planned_date, deliveryAddress: o.delivery_address, branchName: (Array.isArray(b) ? b[0]?.city : b?.city) ?? null, updatedAt: o.updated_at, events: ev.map((e) => ({ status: e.status, at: e.created_at, note: e.note })) };
    }),
  };
}

// ---------- zdjęcia ----------
export type Photo = { uri: string; mimeType?: string | null };
async function upload(bucket: string, path: string, p: Photo) {
  const mime = p.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
  const buf = await (await fetch(p.uri)).arrayBuffer();
  if (buf.byteLength > 10 * 1024 * 1024) return null;
  const { error } = await supabase!.storage.from(bucket).upload(path, buf, { contentType: mime, upsert: false });
  return error ? null : { path, mime, size: buf.byteLength };
}

// ---------- reklamacje ----------
export type ComplaintStatus = 'new' | 'in_review' | 'accepted' | 'rejected' | 'resolved';
export type Complaint = { id: string; product: string; documentNo: string | null; description: string; status: ComplaintStatus; response: string | null; createdAt: string; photos: number };
export const complaintStatusLabel: Record<ComplaintStatus, string> = { new: 'Przyjęta', in_review: 'Rozpatrywana', accepted: 'Uznana', rejected: 'Nieuznana', resolved: 'Zakończona' };

const demoComplaints: Complaint[] = [];

export async function listComplaints(): Promise<Res<Complaint[]>> {
  if (!supabase) return { ok: true, data: demoComplaints };
  const [uid, cid] = await Promise.all([myUserId(), myCompanyId()]);
  const { data, error } = await supabase.from('complaints').select('id, product, document_no, description, status, response, created_at, complaint_files(id)')
    .or(`user_id.eq.${uid},company_id.eq.${cid}`).order('created_at', { ascending: false });
  if (error) return fail(error.message);
  return { ok: true, data: (data ?? []).map((c) => ({ id: c.id, product: c.product, documentNo: c.document_no, description: c.description, status: c.status, response: c.response, createdAt: c.created_at, photos: (c.complaint_files ?? []).length })) };
}

export async function createComplaint(input: { product: string; documentNo: string; description: string; orderId?: string | null }, photos: Photo[], uid: string): Promise<Res<null>> {
  if (input.product.trim().length < 2) return { ok: false, error: 'Wpisz nazwę produktu.' };
  if (input.description.trim().length < 10) return { ok: false, error: 'Opisz problem (co najmniej 10 znaków).' };
  if (!supabase) {
    demoComplaints.unshift({ id: `c${Date.now()}`, product: input.product.trim(), documentNo: input.documentNo.trim() || null, description: input.description.trim(), status: 'new', response: null, createdAt: new Date().toISOString(), photos: photos.length });
    return { ok: true, data: null };
  }
  const { data, error } = await supabase.from('complaints').insert({ user_id: uid, product: input.product.trim(), document_no: input.documentNo.trim() || null, description: input.description.trim(), order_id: input.orderId ?? null }).select('id').single();
  if (error) return fail(error.message);
  for (const [i, p] of photos.entries()) {
    const up = await upload('complaints', `${uid}/${data.id}-${i}.jpg`, p);
    if (up) await supabase.from('complaint_files').insert({ complaint_id: data.id, path: up.path, mime: up.mime, size_bytes: up.size });
  }
  return { ok: true, data: null };
}

// ---------- gwarancje ----------
export async function submitWarranty(input: { product: string; documentNo: string; purchaseDate: string }, photo: Photo | null, me: { id: string }): Promise<Res<null>> {
  if (input.product.trim().length < 2) return { ok: false, error: 'Wpisz nazwę produktu.' };
  if (input.documentNo.trim().length < 3) return { ok: false, error: 'Wpisz numer faktury lub paragonu.' };
  if (input.purchaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.purchaseDate)) return { ok: false, error: 'Data zakupu w formacie RRRR-MM-DD.' };
  if (!supabase) return { ok: true, data: null };
  const cid = await myCompanyId();
  const { data: c } = await supabase.from('companies').select('id').eq('id', cid).maybeSingle();
  if (!c) return { ok: false, error: 'Gwarancje rejestrują firmy w programie Razem więcej.' };
  let filePath: string | null = null;
  if (photo) {
    const up = await upload('warranties', `${c.id}/${Date.now()}.jpg`, photo);
    filePath = up?.path ?? null;
  }
  const { error } = await supabase.from('warranties').insert({ company_id: c.id, submitted_by: me.id, product: input.product.trim(), document_no: input.documentNo.trim(), purchase_date: input.purchaseDate || null, file_path: filePath });
  if (!error) invalidateProgram();
  return error ? fail(error.message) : { ok: true, data: null };
}
