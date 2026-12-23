'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice } from '@/components/Field';
import { MemberCard } from '@/components/MemberCard';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { Badge, Button, ButtonLink, Card, Container, Empty, Loading, type Tone } from '@/components/ui';
import {
  ago, complaintLabel, createComplaint, emptyDetails, getDetails, getMarketing, getProgram, listComplaints, listOrders, listQuestions, listRewards,
  orderLabel, orderSteps, redeem, saveDetails, setMarketing, updateFullName, validateDetails,
  type AccountDetails, type Complaint, type ComplaintStatus, type Order, type Question, type Redemption, type Reward,
} from '@/lib/data';

type Tab = 'dane' | 'karta' | 'nagrody' | 'zamowienia' | 'reklamacje' | 'pytania' | 'ustawienia';

export function ProfileView() {
  const { status, profile, signOut } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const member = !!profile?.companyName;
  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: 'dane', label: 'Dane konta', show: true },
    { id: 'karta', label: 'Karta wykonawcy', show: member },
    { id: 'nagrody', label: 'Nagrody', show: member },
    { id: 'zamowienia', label: 'Zamówienia', show: member },
    { id: 'reklamacje', label: 'Reklamacje', show: true },
    { id: 'pytania', label: 'Moje pytania', show: true },
    { id: 'ustawienia', label: 'Ustawienia', show: true },
  ];
  const visible = tabs.filter((t) => t.show);
  const asked = sp.get('tab') as Tab | null;
  const tab: Tab = visible.some((t) => t.id === asked) ? asked! : 'dane';

  if (status === 'loading') return <Container><Loading /></Container>;
  if (status === 'signedOut') return (
    <Container className="grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_480px]">
      <Card>
        <h1 className="text-4xl font-black">Profil</h1>
        <p className="mt-2 text-bm-ink-2">Zaloguj się, żeby zobaczyć punkty, zamówienia, gwarancje i swoje pytania.</p>
        <div className="mt-6 flex flex-wrap gap-3"><ButtonLink href="/logowanie?dalej=/profil">Zaloguj się</ButtonLink><ButtonLink href="/rejestracja" variant="secondary">Załóż konto</ButtonLink></div>
      </Card>
      <Card><h2 className="text-xl font-black">Wygląd aplikacji</h2><div className="mt-4"><ThemeSwitcher /></div></Card>
    </Container>
  );
  const initials = profile!.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <>
      <section className="bg-[linear-gradient(180deg,var(--bm-header-from),var(--bm-header-to))]">
        <Container className="flex items-center gap-6 py-10">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-bm-accent text-2xl font-black text-bm-on-accent">{initials}</span>
          <div>
            <h1 className="text-4xl font-black tracking-tight">{profile!.fullName}</h1>
            <p className="text-bm-ink-2">{profile!.email}{profile!.companyName ? ` · ${profile!.companyName}` : ''}</p>
            <div className="mt-2"><Badge tone={member ? 'ok' : 'info'}>{member ? 'W programie Razem więcej' : profile!.role === 'klient' ? 'Inwestor' : 'Konto'}</Badge></div>
          </div>
        </Container>
      </section>
      <Container className="grid gap-8 py-8 lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav aria-label="Sekcje profilu" className="chamfer-card h-fit bg-bm-surface p-3">
          {visible.map((t) => (
            <Link key={t.id} href={`/profil?tab=${t.id}`} scroll={false} aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-h-12 items-center rounded-lg px-4 text-[16px] ${tab === t.id ? 'bg-bm-fill-2 font-bold text-bm-accent-ink' : 'hover:bg-bm-fill'}`}>{t.label}</Link>
          ))}
          <button onClick={async () => { await signOut(); router.replace('/logowanie'); router.refresh(); }} className="mt-1 flex min-h-12 w-full items-center rounded-lg border-t border-bm-line px-4 text-left font-bold text-bm-accent-ink hover:bg-bm-fill">Wyloguj się</button>
        </nav>
        <div className="min-w-0">
          {tab === 'dane' ? <DetailsTab /> : tab === 'karta' ? <CardTab /> : tab === 'nagrody' ? <RewardsTab /> : tab === 'zamowienia' ? <OrdersTab />
            : tab === 'reklamacje' ? <ComplaintsTab /> : tab === 'pytania' ? <QuestionsTab /> : <SettingsTab />}
        </div>
      </Container>
    </>
  );
}

function Section({ title, lead, children, action }: { title: string; lead?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <Card as="section">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h2 className="text-2xl font-black">{title}</h2>{lead ? <p className="mt-1 text-bm-ink-2">{lead}</p> : null}</div>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </Card>
  );
}

function DetailsTab() {
  const { profile, reload } = useAuth();
  const [name, setName] = useState(profile!.fullName);
  const [d, setD] = useState<AccountDetails | null>(null);
  const [errs, setErrs] = useState<Partial<Record<keyof AccountDetails, string>>>({});
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { getDetails(profile!.id).then(setD); }, [profile]);
  if (!d) return <Loading />;
  const set = (k: keyof AccountDetails, v: string) => setD({ ...d, [k]: v });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = validateDetails(d!);
    setErrs(ve); setMsg(null);
    if (Object.keys(ve).length) return;
    setBusy(true);
    const a = name.trim() !== profile!.fullName ? await updateFullName(profile!.id, name) : { ok: true as const, data: null };
    const b = a.ok ? await saveDetails(profile!.id, d!) : a;
    setBusy(false);
    if (!b.ok) return setMsg({ tone: 'bad', text: b.error });
    setMsg({ tone: 'ok', text: 'Zapisano dane konta.' });
    reload();
  }

  return (
    <Section title="Dane konta" lead="Adres i dane do faktury są opcjonalne. Widzisz je tylko Ty i administrator Budmat.">
      <form onSubmit={submit} noValidate className="grid gap-8">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-bold">Dane osobowe</legend>
          <Field id="d-name" label="Imię i nazwisko" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <Field id="d-email" label="E-mail" value={profile!.email} readOnly disabled hint="Zmianę adresu e-mail zgłoś na pomoc@budmat.com." />
          <Field id="d-phone" label="Telefon (opcjonalnie)" type="tel" autoComplete="tel" value={d.phone} onChange={(e) => set('phone', e.target.value)} error={errs.phone} />
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-[2fr_1fr_1.4fr]">
          <legend className="mb-3 text-lg font-bold">Adres (opcjonalnie)</legend>
          <Field id="d-street" label="Ulica i numer" autoComplete="street-address" value={d.street} onChange={(e) => set('street', e.target.value)} error={errs.street} />
          <Field id="d-zip" label="Kod pocztowy" autoComplete="postal-code" placeholder="00-000" inputMode="numeric" value={d.postalCode} onChange={(e) => set('postalCode', e.target.value)} error={errs.postalCode} />
          <Field id="d-city" label="Miejscowość" autoComplete="address-level2" value={d.city} onChange={(e) => set('city', e.target.value)} error={errs.city} />
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-bold">Dane do faktury (opcjonalnie)</legend>
          <Field id="d-inv" label="Nazwa firmy lub imię i nazwisko" autoComplete="organization" value={d.invoiceName} onChange={(e) => set('invoiceName', e.target.value)} error={errs.invoiceName} />
          <Field id="d-nip" label="NIP (opcjonalnie)" inputMode="numeric" value={d.nip} onChange={(e) => set('nip', e.target.value)} error={errs.nip} />
        </fieldset>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button type="submit" disabled={busy} className="w-fit">{busy ? 'Zapisywanie…' : 'Zapisz zmiany'}</Button>
      </form>
    </Section>
  );
}

function CardTab() {
  const { profile } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => { getProgram().then((r) => setCode(r.ok ? r.data.memberCode : '')); }, []);
  return (
    <Section title="Karta wykonawcy" lead="Pokaż kod przy kasie w oddziale, żeby zakupy trafiły na konto firmy.">
      {code === null ? <Loading /> : <MemberCard code={code} company={profile!.companyName ?? ''} name={profile!.fullName} />}
    </Section>
  );
}

const rTone: Record<Redemption['status'], Tone> = { pending: 'warn', approved: 'info', delivered: 'ok', rejected: 'bad' };
const rLabel: Record<Redemption['status'], string> = { pending: 'Oczekuje', approved: 'Gotowa do odbioru', delivered: 'Wydana', rejected: 'Odrzucona' };
function RewardsTab() {
  const [data, setData] = useState<{ rewards: Reward[]; redemptions: Redemption[]; points: number } | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(() => listRewards().then((r) => r.ok ? setData(r.data) : setMsg({ tone: 'bad', text: r.error })), []);
  useEffect(() => { load(); }, [load]);
  if (!data) return msg ? <Notice tone="bad">{msg.text}</Notice> : <Loading />;
  return (
    <div className="grid gap-8">
      <Section title="Nagrody" lead={`Masz ${data.points.toLocaleString('pl-PL')} pkt. Nagrodę odbierzesz w wybranym oddziale.`}>
        {msg ? <div className="mb-4"><Notice tone={msg.tone}>{msg.text}</Notice></div> : null}
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.rewards.map((w) => {
            const enough = data.points >= w.pointsCost;
            return (
              <li key={w.id} className="flex flex-col gap-3 rounded-2xl bg-bm-fill p-5">
                <b className="text-lg">{w.title}</b>
                {w.description ? <p className="flex-1 text-bm-ink-2">{w.description}</p> : <span className="flex-1" />}
                <p className="text-2xl font-black">{w.pointsCost.toLocaleString('pl-PL')} pkt</p>
                <Button variant={enough ? 'primary' : 'secondary'} disabled={!enough} onClick={async () => {
                  if (!confirm(`Wymienić ${w.pointsCost} pkt na „${w.title}”?`)) return;
                  const r = await redeem(w);
                  setMsg(r.ok ? { tone: 'ok', text: 'Wymiana przyjęta. Damy znać, gdy nagroda będzie do odbioru.' } : { tone: 'bad', text: r.error });
                  load();
                }}>{enough ? 'Wymień' : `Brakuje ${(w.pointsCost - data.points).toLocaleString('pl-PL')} pkt`}</Button>
              </li>
            );
          })}
        </ul>
      </Section>
      <Section title="Historia wymian">
        {data.redemptions.length ? (
          <ul>{data.redemptions.map((x, i) => (
            <li key={x.id} className={`flex min-h-14 items-center gap-4 py-3 ${i ? 'border-t border-bm-line' : ''}`}>
              <div className="flex-1"><b>{x.rewardTitle}</b><span className="block text-sm text-bm-muted">{x.points} pkt · {ago(x.createdAt)}{x.note ? ` · ${x.note}` : ''}</span></div>
              <Badge tone={rTone[x.status]}>{rLabel[x.status]}</Badge>
            </li>))}</ul>
        ) : <Empty>Nie wymieniałeś jeszcze punktów.</Empty>}
      </Section>
    </div>
  );
}

function OrdersTab() {
  const [list, setList] = useState<Order[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { listOrders().then((r) => setList(r.ok ? r.data : [])); }, []);
  if (!list) return <Loading />;
  return (
    <Section title="Zamówienia" lead="Statusy zamówień i dostaw z oddziałów Budmat.">
      {list.length ? (
        <ul className="grid gap-4">
          {list.map((o) => {
            const step = orderSteps.indexOf(o.status === 'ready' ? 'shipping' : o.status);
            return (
              <li key={o.id} className="rounded-2xl bg-bm-fill p-5">
                <button className="flex w-full flex-wrap items-center justify-between gap-3 text-left" aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)}>
                  <span><b className="block text-lg">{o.number}</b><span className="text-bm-ink-2">{o.summary}</span></span>
                  <Badge tone={o.status === 'delivered' ? 'ok' : o.status === 'cancelled' ? 'bad' : 'info'}>{orderLabel[o.status]}</Badge>
                </button>
                {o.status !== 'cancelled' ? (
                  <ol className="mt-4 grid grid-cols-4 gap-2" aria-label="Postęp zamówienia">
                    {orderSteps.map((s, i) => (
                      <li key={s} className="grid gap-1.5">
                        <span className={`h-1.5 rounded-full ${i <= step ? 'bg-bm-accent' : 'bg-bm-line-3'}`} />
                        <span className={`text-sm ${i <= step ? 'font-bold' : 'text-bm-muted'}`}>{s === 'shipping' && o.status === 'ready' ? orderLabel.ready : orderLabel[s]}</span>
                      </li>
                    ))}
                  </ol>
                ) : null}
                {open === o.id ? (
                  <div className="mt-4 grid gap-2 border-t border-bm-line pt-4 text-[15px]">
                    {o.plannedDate ? <p>Planowana dostawa: <b>{new Date(o.plannedDate).toLocaleDateString('pl-PL')}</b></p> : null}
                    {o.deliveryAddress ? <p>Adres: {o.deliveryAddress}</p> : null}
                    {o.branchName ? <p>Oddział: {o.branchName}</p> : null}
                    <ul className="mt-2 grid gap-1">{[...o.events].reverse().map((e) => (
                      <li key={e.at + e.status} className="text-bm-ink-2"><b className="text-bm-ink">{orderLabel[e.status]}</b> · {new Date(e.at).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}{e.note ? ` · ${e.note}` : ''}</li>
                    ))}</ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : <Empty>Nie masz jeszcze zamówień. Pojawią się tu, gdy oddział je zarejestruje.</Empty>}
    </Section>
  );
}

const cTone: Record<ComplaintStatus, Tone> = { new: 'info', in_review: 'warn', accepted: 'ok', rejected: 'bad', resolved: 'ok' };
function ComplaintsTab() {
  const { profile } = useAuth();
  const [list, setList] = useState<Complaint[] | null>(null);
  const [f, setF] = useState({ product: '', documentNo: '', description: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => listComplaints().then((r) => setList(r.ok ? r.data : [])), []);
  useEffect(() => { load(); }, [load]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await createComplaint(f, files, profile!.id);
    setBusy(false);
    if (!r.ok) return setMsg({ tone: 'bad', text: r.error });
    setMsg({ tone: 'ok', text: 'Reklamacja przyjęta. Odpowiemy w aplikacji.' });
    setF({ product: '', documentNo: '', description: '' }); setFiles([]); (e.target as HTMLFormElement).reset(); load();
  }
  return (
    <div className="grid gap-8">
      <Section title="Zgłoś reklamację" lead="Opisz problem i dodaj zdjęcia. Na zgłoszenie odpowiemy zwykle w ciągu 2 dni roboczych.">
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field id="c-product" label="Produkt" value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} />
          <Field id="c-doc" label="Numer faktury (opcjonalnie)" value={f.documentNo} onChange={(e) => setF({ ...f, documentNo: e.target.value })} />
          <div className="grid gap-1.5 sm:col-span-2">
            <label htmlFor="c-desc" className="text-sm font-medium text-bm-ink-2">Opis problemu</label>
            <textarea id="c-desc" rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="rounded-[10px] border border-bm-line-3 bg-bm-surface p-4 text-base" />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <label htmlFor="c-files" className="text-sm font-medium text-bm-ink-2">Zdjęcia (do 3)</label>
            <input id="c-files" type="file" accept="image/jpeg,image/png" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 3))}
              className="text-[15px] file:mr-3 file:h-11 file:border-0 file:bg-bm-fill-2 file:px-4 file:font-bold" />
          </div>
          {msg ? <div className="sm:col-span-2"><Notice tone={msg.tone}>{msg.text}</Notice></div> : null}
          <div className="sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? 'Wysyłanie…' : 'Wyślij reklamację'}</Button></div>
        </form>
      </Section>
      <Section title="Twoje reklamacje">
        {!list ? <Loading /> : list.length ? (
          <ul>{list.map((c, i) => (
            <li key={c.id} className={`grid gap-1 py-4 ${i ? 'border-t border-bm-line' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-3"><b className="text-lg">{c.product}</b><Badge tone={cTone[c.status]}>{complaintLabel[c.status]}</Badge></div>
              <p className="text-bm-ink-2">{c.description}</p>
              <p className="text-sm text-bm-muted">{ago(c.createdAt)}{c.documentNo ? ` · ${c.documentNo}` : ''}{c.photos ? ` · zdjęcia: ${c.photos}` : ''}</p>
              {c.response ? <p className="mt-1 rounded-xl bg-bm-info-bg p-3 text-bm-info-ink"><b>Odpowiedź Budmat:</b> {c.response}</p> : null}
            </li>))}</ul>
        ) : <Empty>Nie masz zgłoszonych reklamacji.</Empty>}
      </Section>
    </div>
  );
}

function QuestionsTab() {
  const { profile } = useAuth();
  const [list, setList] = useState<Question[] | null>(null);
  useEffect(() => { listQuestions('moje', profile!.id).then((r) => setList(r.ok ? r.data : [])); }, [profile]);
  return (
    <Section title="Moje pytania" action={<ButtonLink href="/spolecznosc" variant="secondary">Zadaj pytanie</ButtonLink>}>
      {!list ? <Loading /> : list.length ? (
        <ul>{list.map((q, i) => (
          <li key={q.id} className={i ? 'border-t border-bm-line' : ''}>
            <Link href={`/spolecznosc?pytanie=${q.id}`} className="flex min-h-16 items-center justify-between gap-4 py-3 hover:text-bm-accent-ink">
              <span><b className="block">{q.body}</b><span className="text-sm text-bm-muted">{ago(q.createdAt)}</span></span>
              {q.answersCount ? <Badge tone="ok">{q.answersCount} odp.</Badge> : <Badge tone="warn">Czeka</Badge>}
            </Link>
          </li>))}</ul>
      ) : <Empty>Nie zadałeś jeszcze pytania.</Empty>}
    </Section>
  );
}

function SettingsTab() {
  const { profile, demo } = useAuth();
  const [mk, setMk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { getMarketing(profile!.id).then(setMk); }, [profile]);
  return (
    <div className="grid gap-8">
      <Section title="Wygląd aplikacji" lead="Systemowy dopasowuje się do ustawień komputera.">
        <ThemeSwitcher />
      </Section>
      <Section title="Zgody">
        <label className="flex min-h-12 items-center justify-between gap-4">
          <span>Informacje o nowościach i promocjach Budmat</span>
          <button type="button" role="switch" aria-checked={mk} aria-label="Informacje o nowościach i promocjach Budmat"
            onClick={async () => { setErr(null); const v = !mk; setMk(v); const r = await setMarketing(profile!.id, v); if (!r.ok) { setMk(!v); setErr(r.error); } }}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${mk ? 'bg-bm-accent' : 'bg-bm-line-3'}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${mk ? 'left-7' : 'left-1'}`} />
          </button>
        </label>
        {err ? <div className="mt-3"><Notice tone="bad">{err}</Notice></div> : null}
      </Section>
      <Section title="Bezpieczeństwo">
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/reset-hasla" variant="secondary">Zmień hasło</ButtonLink>
          <ButtonLink href="/usun-konto" variant="danger">Usuń konto</ButtonLink>
        </div>
        <p className="mt-3 text-sm text-bm-muted">Usunięcie konta kasuje dane osobowe, pytania i zdjęcia. {demo ? 'W trybie demonstracyjnym nic nie jest zapisywane w bazie.' : ''}</p>
      </Section>
    </div>
  );
}
