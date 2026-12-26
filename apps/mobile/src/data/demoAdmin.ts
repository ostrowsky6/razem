import type { Role } from '@budmat/theme';
import { Asset } from 'expo-asset';

import type {
  AdminComplaint, AdminQuestion, AdminRedemption, AdminReport, AdminUser, AdminWarranty, Application, CompanyFull, ComplaintStatus, Overview, Res, UserDetails,
} from '@/data/admin';

/**
 * Panel Budmat w wersji demonstracyjnej (bez bazy): przykładowe konta, firmy i sprawy,
 * które można zatwierdzać i zmieniać. Stan żyje w pamięci do odświeżenia aplikacji.
 */
const ok = <T,>(data: T): Res<T> => ({ ok: true, data });
const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();
// Ścieżka do przykładowej faktury (działa na iOS, Androidzie i w przeglądarce); wyliczana dopiero przy użyciu.
let invoice: string | null | undefined;
const invoiceUri = () => (invoice ??= Asset.fromModule(require('@/assets/images/demo/faktura.png')).uri ?? null);

const companies: CompanyFull[] = [
  { id: 'c-dachpol', name: 'Dach-Pol', nip: '1234563218', points: 1240, member_code: 'BM00012345', ledger: [
    { id: 3, amount: 120, reason: 'Faktura FV/12/2026/123', created_at: ago(30) },
    { id: 2, amount: -800, reason: 'Nagroda: Kurtka robocza Budmat', created_at: ago(240) },
    { id: 1, amount: 1920, reason: 'Faktury z listopada', created_at: ago(600) },
  ] },
  { id: 'c-kowalscy', name: 'Kowalscy Dachy', nip: '5260250995', points: 3480, member_code: 'BM00023456', ledger: [{ id: 4, amount: 3480, reason: 'Faktury z 2026 roku', created_at: ago(900) }] },
  { id: 'c-rynna', name: 'Hurtownia Rynna', nip: '7740001454', points: 860, member_code: 'BM00034567', ledger: [{ id: 5, amount: 860, reason: 'Faktura FV/11/2026/044', created_at: ago(400) }] },
  { id: 'c-budmat', name: 'Budmat Bogdan Więcek', nip: '7740015083', points: 0, member_code: 'BM27069202', ledger: [] },
];
const co = (id: string) => companies.find((c) => c.id === id)!;

const users: AdminUser[] = [
  { id: 'demo-admin', email: 'admin@budmat.com', full_name: 'Piotr Ostrowski', role: 'admin', status: 'active', company_id: 'c-budmat', company_name: 'Budmat Bogdan Więcek', company_nip: '7740015083', points: 0, member_code: 'BM27069202', created_at: ago(72), last_sign_in_at: ago(0.1) },
  { id: 'demo', email: 'piotr@dach-pol.pl', full_name: 'Piotr Ostrowski', role: 'wykonawca', status: 'active', company_id: 'c-dachpol', company_name: 'Dach-Pol', company_nip: '1234563218', points: 1240, member_code: 'BM00012345', created_at: ago(500), last_sign_in_at: ago(2) },
  { id: 'u-jan', email: 'jan@kowalscy-dachy.pl', full_name: 'Jan Kowalski', role: 'dyrektor', status: 'active', company_id: 'c-kowalscy', company_name: 'Kowalscy Dachy', company_nip: '5260250995', points: 3480, member_code: 'BM00023456', created_at: ago(900), last_sign_in_at: ago(20) },
  { id: 'u-adam', email: 'adam@kowalscy-dachy.pl', full_name: 'Adam Wiśniewski', role: 'pracownik', status: 'active', company_id: 'c-kowalscy', company_name: 'Kowalscy Dachy', company_nip: '5260250995', points: 3480, member_code: 'BM00023456', created_at: ago(700), last_sign_in_at: ago(48) },
  { id: 'u-marta', email: 'marta@rynna.pl', full_name: 'Marta Zielińska', role: 'dystrybutor', status: 'active', company_id: 'c-rynna', company_name: 'Hurtownia Rynna', company_nip: '7740001454', points: 860, member_code: 'BM00034567', created_at: ago(300), last_sign_in_at: ago(5) },
  { id: 'demo-inwestor', email: 'ewa.nowak@example.pl', full_name: 'Ewa Nowak', role: 'klient', status: 'active', company_id: null, company_name: null, company_nip: null, points: null, member_code: null, created_at: ago(50), last_sign_in_at: ago(1) },
  { id: 'u-tomasz', email: 'tomasz.k@example.pl', full_name: 'Tomasz Krawczyk', role: 'klient', status: 'active', company_id: null, company_name: null, company_nip: null, points: null, member_code: null, created_at: ago(30), last_sign_in_at: ago(3) },
  { id: 'u-spam', email: 'tanie-dachy@example.com', full_name: 'Tanie Dachy 24', role: 'klient', status: 'blocked', company_id: null, company_name: null, company_nip: null, points: null, member_code: null, created_at: ago(10), last_sign_in_at: ago(9) },
];
const details: Record<string, NonNullable<UserDetails>> = {
  demo: { phone: '600 100 200', street: 'ul. Leśna 4', postal_code: '09-500', city: 'Gostynin', invoice_name: 'Dach-Pol', nip: '1234563218' },
  'u-jan': { phone: '601 222 333', street: 'ul. Dworcowa 12', postal_code: '09-400', city: 'Płock', invoice_name: 'Kowalscy Dachy', nip: '5260250995' },
};

const applications: Application[] = [
  { id: 'a1', company_name: 'Dekarstwo Nowak', nip: '7740015083', created_at: ago(5), user: { full_name: 'Ewa Nowak' } },
  { id: 'a2', company_name: 'Blacharz Sierpc', nip: '5260250995', created_at: ago(26), user: { full_name: 'Tomasz Krawczyk' } },
];

const warranties: AdminWarranty[] = [
  { id: 'w1', product: 'Blachodachówka modułowa', document_no: 'FV/12/2026/123', purchase_date: '2026-12-05', status: 'pending', valid_until: null, file_path: 'demo/faktura.png', decision_note: null, created_at: ago(3), company: { name: 'Dach-Pol' }, submitter: { full_name: 'Piotr Ostrowski' } },
  { id: 'w2', product: 'System rynnowy 125/90', document_no: 'FV/12/2026/141', purchase_date: '2026-12-12', status: 'pending', valid_until: null, file_path: 'demo/faktura.png', decision_note: null, created_at: ago(20), company: { name: 'Kowalscy Dachy' }, submitter: { full_name: 'Adam Wiśniewski' } },
  { id: 'w3', product: 'Panele elewacyjne', document_no: 'FV/10/2026/087', purchase_date: '2026-10-14', status: 'active', valid_until: '2036-10-14', file_path: 'demo/faktura.png', decision_note: 'Faktura zgodna', created_at: ago(900), company: { name: 'Dach-Pol' }, submitter: { full_name: 'Piotr Ostrowski' } },
];

const redemptions: AdminRedemption[] = [
  { id: 'x1', reward_title: 'Zestaw narzędzi dekarskich', points: 1500, status: 'pending', note: null, created_at: ago(4), company: { name: 'Kowalscy Dachy' }, user: { full_name: 'Jan Kowalski' } },
  { id: 'x2', reward_title: 'Kurtka robocza Budmat', points: 800, status: 'approved', note: 'Odbiór w oddziale Gostynin', created_at: ago(50), company: { name: 'Dach-Pol' }, user: { full_name: 'Piotr Ostrowski' } },
  { id: 'x3', reward_title: 'Bon 500 zł na materiały', points: 4000, status: 'delivered', note: null, created_at: ago(700), company: { name: 'Kowalscy Dachy' }, user: { full_name: 'Jan Kowalski' } },
];

const questions: AdminQuestion[] = [
  { id: 'q1', body: 'Jaki minimalny spadek dachu jest potrzebny pod blachodachówkę modułową?', author_name: 'Tomasz K.', author_role: 'klient', is_hidden: false, created_at: ago(0.3), answers: [{ count: 0 }] },
  { id: 'q2', body: 'Jak wykończyć dach przy kominie? Zostały mi szczeliny przy obróbce.', author_name: 'Marek W.', author_role: 'klient', is_hidden: false, created_at: ago(2), answers: [{ count: 1 }] },
  { id: 'q9', body: 'NAJTAŃSZE DACHY W POLSCE!!! Zadzwoń teraz, rabat 70%', author_name: 'Tanie Dachy 24', author_role: 'klient', is_hidden: true, created_at: ago(9), answers: [{ count: 0 }] },
];
let reports: AdminReport[] = [
  { id: 'r1', reason: 'spam', created_at: ago(8), question: { id: 'q9', body: questions[2].body, author_name: 'Tanie Dachy 24', is_hidden: true }, answer: null },
  { id: 'r2', reason: 'offensive', created_at: ago(1), question: null, answer: { id: 'an7', body: 'Kto to tak położył? Amatorszczyzna.', author_name: 'Anonim', is_hidden: false, question_id: 'q2' } },
];

const complaints: AdminComplaint[] = [
  { id: 'k1', product: 'Rynna 125 mm, 4 mb', document_no: 'FV/12/2026/101', description: 'Rynna przyszła wgnieciona na całej długości, opakowanie było rozdarte.', status: 'new', response: null, created_at: ago(6), company: { name: 'Dach-Pol' }, user: { full_name: 'Piotr Ostrowski' }, files: [] },
  { id: 'k2', product: 'Blachodachówka, kolor grafit', document_no: 'FV/11/2026/090', description: 'Odcień jednego arkusza różni się od reszty dachu.', status: 'in_review', response: 'Sprawdzamy partię produkcyjną, odezwiemy się do piątku.', created_at: ago(60), company: { name: 'Kowalscy Dachy' }, user: { full_name: 'Jan Kowalski' }, files: [] },
];

export const demoAdmin = {
  overview(): Res<Overview> {
    return ok({
      applications: applications.length,
      warranties: warranties.filter((w) => w.status === 'pending').length,
      redemptions: redemptions.filter((x) => x.status === 'pending' || x.status === 'approved').length,
      reports: reports.length,
      complaints: complaints.filter((k) => k.status === 'new' || k.status === 'in_review').length,
      users: users.length,
      members: new Set(users.filter((u) => u.company_id).map((u) => u.company_id)).size,
    });
  },
  users: () => ok(users.map((u) => ({ ...u, points: u.company_id ? co(u.company_id).points : null, company_name: u.company_id ? co(u.company_id).name : null }))),
  setRole(id: string, role: Role) { const u = users.find((x) => x.id === id); if (u) u.role = role; return ok(null); },
  setBlocked(id: string, blocked: boolean) { const u = users.find((x) => x.id === id); if (u) u.status = blocked ? 'blocked' : 'active'; return ok(null); },
  details: (id: string): UserDetails => details[id] ?? null,
  company: (id: string) => (companies.some((c) => c.id === id) ? ok({ ...co(id), ledger: [...co(id).ledger] }) : ({ ok: false, error: 'Nie ma takiej firmy.' } as const)),
  rename(id: string, name: string) { co(id).name = name.trim(); return ok(null); },
  addPoints(id: string, amount: number, reason: string): Res<number> {
    const c = co(id);
    if (c.points + amount < 0) return { ok: false, error: 'Firma nie może mieć ujemnych punktów.' };
    c.points += amount;
    c.ledger.unshift({ id: Date.now(), amount, reason: reason.trim(), created_at: new Date().toISOString() });
    return ok(c.points);
  },
  applications: () => ok([...applications]),
  decideApplication(id: string) { const i = applications.findIndex((a) => a.id === id); if (i >= 0) applications.splice(i, 1); return ok(null); },
  warranties: (status: 'pending' | 'done') => ok(warranties.filter((w) => (status === 'pending' ? w.status === 'pending' : w.status !== 'pending'))),
  warrantyUrl: () => invoiceUri(),
  decideWarranty(id: string, approve: boolean, o: { validUntil?: string; note?: string; points?: number }) {
    const w = warranties.find((x) => x.id === id);
    if (!w || w.status !== 'pending') return { ok: false, error: 'Ta sprawa jest już zamknięta.' } as const;
    w.status = approve ? 'active' : 'rejected';
    w.valid_until = approve ? o.validUntil ?? null : null;
    w.decision_note = o.note?.trim() || null;
    const c = companies.find((x) => x.name === w.company?.name);
    if (approve && c && o.points) { c.points += o.points; c.ledger.unshift({ id: Date.now(), amount: o.points, reason: `Gwarancja: ${w.product}`, created_at: new Date().toISOString() }); }
    return ok(null);
  },
  redemptions: (open: boolean) => ok(redemptions.filter((x) => (open ? x.status === 'pending' || x.status === 'approved' : x.status === 'delivered' || x.status === 'rejected'))),
  setRedemption(id: string, status: AdminRedemption['status'], note?: string) {
    const x = redemptions.find((r) => r.id === id);
    if (!x) return ok(null);
    if (status === 'rejected') { const c = companies.find((k) => k.name === x.company?.name); if (c) c.points += x.points; }
    x.status = status; if (note?.trim()) x.note = note.trim();
    return ok(null);
  },
  reports: () => ok([...reports]),
  moderate(r: AdminReport, action: 'remove' | 'dismiss' | 'restore') {
    const id = r.answer?.id ?? r.question?.id;
    if (action !== 'dismiss') { const q = questions.find((x) => x.id === id); if (q) q.is_hidden = action === 'remove'; }
    reports = reports.filter((x) => (x.answer?.id ?? x.question?.id) !== id);
    return ok(null);
  },
  questions: () => ok([...questions]),
  setHidden(id: string, hidden: boolean) { const q = questions.find((x) => x.id === id); if (q) q.is_hidden = hidden; return ok(null); },
  complaints: (open: boolean) => ok(complaints.filter((k) => (open ? k.status === 'new' || k.status === 'in_review' : !(k.status === 'new' || k.status === 'in_review')))),
  updateComplaint(id: string, status: ComplaintStatus, response: string) { const k = complaints.find((x) => x.id === id); if (k) { k.status = status; k.response = response.trim() || null; } return ok(null); },
};
