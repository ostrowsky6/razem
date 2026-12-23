'use client';
import { validateCompanyName, validateNip } from '@budmat/core';
import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice, btn } from '@/components/Field';
import { MemberCard } from '@/components/MemberCard';
import { Badge, Button, ButtonLink, Card, Container, Empty, Kicker, Loading, PageHead } from '@/components/ui';
import { getProgram, listOrders, orderLabel, submitWarranty, type Order, type Program } from '@/lib/data';

const perks = [
  { t: 'Punkty za zakupy', b: 'Każda faktura z Budmat to punkty dla Twojej firmy. Wymienisz je na nagrody.' },
  { t: 'Gwarancje z faktur', b: 'Rejestrujesz gwarancję na podstawie zdjęcia faktury i masz ją zawsze pod ręką.' },
  { t: 'Zamówienia i dostawy', b: 'Widzisz status zamówienia, termin dostawy i historię zmian.' },
  { t: 'Karta wykonawcy', b: 'Kod QR do okazania przy kasie w każdym oddziale Budmat.' },
];
const wTone = { active: 'ok', pending: 'warn', rejected: 'bad' } as const;
const wLabel = { active: 'Aktywna', pending: 'Weryfikacja', rejected: 'Odrzucona' };

export function ProgramView() {
  const { status, profile, application } = useAuth();
  const member = !!profile?.companyName;
  if (status === 'loading') return <Container><Loading /></Container>;
  return (
    <>
      <PageHead kicker="Razem więcej" title="Program" lead={member ? `${profile?.companyName}: punkty, gwarancje i zamówienia w jednym miejscu.` : 'Program lojalnościowy Budmat dla wykonawców i firm.'}>
        {member ? <ButtonLink href="#gwarancja">Zarejestruj gwarancję</ButtonLink> : null}
      </PageHead>
      <Container className="py-8">{member ? <Member /> : <Guest pending={application?.status === 'pending' ? application.companyName : null} signedIn={status === 'signedIn'} />}</Container>
    </>
  );
}

function Guest({ pending, signedIn }: { pending: string | null; signedIn: boolean }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_480px]">
      <section aria-label="Co daje program" className="grid gap-6 sm:grid-cols-2">
        {perks.map((p) => (
          <Card key={p.t}><h2 className="text-xl font-black">{p.t}</h2><p className="mt-2 text-bm-ink-2">{p.b}</p></Card>
        ))}
      </section>
      <Card as="aside" className="flex flex-col gap-4">
        <h2 id="dolacz" className="scroll-mt-24 text-2xl font-black">Dołącz do programu</h2>
        {pending ? (
          <Notice tone="warn">Wniosek firmy {pending} czeka na weryfikację. Damy znać, gdy go zatwierdzimy.</Notice>
        ) : signedIn ? <JoinForm /> : (
          <>
            <p className="text-bm-ink-2">Załóż konto firmy i zacznij zbierać punkty. Rejestracja zajmuje kilka minut.</p>
            <ButtonLink href="/rejestracja">Dołącz do programu</ButtonLink>
            <p className="text-[15px]">Masz konto? <Link href="/logowanie?dalej=/program" className="font-bold text-bm-link">Zaloguj się</Link></p>
          </>
        )}
      </Card>
    </div>
  );
}

function JoinForm() {
  const { applyToProgram } = useAuth();
  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [errs, setErrs] = useState<{ name?: string | null; nip?: string | null }>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = { name: validateCompanyName(name), nip: validateNip(nip) };
    setErrs(ve);
    if (ve.name || ve.nip) return;
    setBusy(true); setErr(null);
    const r = await applyToProgram(name, nip);
    setBusy(false);
    if (!r.ok) setErr(r.error);
  }
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <p className="text-bm-ink-2">Podaj dane firmy. Po weryfikacji NIP konto dołączy do programu.</p>
      <Field id="j-name" label="Nazwa firmy" value={name} onChange={(e) => setName(e.target.value)} error={errs.name} />
      <Field id="j-nip" label="NIP" inputMode="numeric" value={nip} onChange={(e) => setNip(e.target.value)} error={errs.nip} />
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>{busy ? 'Wysyłanie…' : 'Wyślij wniosek'}</button>
    </form>
  );
}

function Member() {
  const { profile } = useAuth();
  const [p, setP] = useState<Program | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [r, o] = await Promise.all([getProgram(), listOrders()]);
    if (r.ok) setP(r.data); else setErr(r.error);
    if (o.ok) setOrders(o.data);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <Notice tone="bad">{err}</Notice>;
  if (!p) return <Loading />;
  const active = orders.find((o) => o.status !== 'delivered' && o.status !== 'cancelled');

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
      <div className="grid content-start gap-8">
        <MemberCard code={p.memberCode} company={profile?.companyName ?? ''} name={profile?.fullName ?? ''} />
        <Card as="section">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-black">Gwarancje</h2>
            <span className="text-bm-muted">{p.warranties.length}</span>
          </div>
          {p.warranties.length ? (
            <ul className="mt-3">
              {p.warranties.map((w, i) => (
                <li key={w.id} className={`flex min-h-16 items-center gap-4 py-3 ${i ? 'border-t border-bm-line' : ''}`}>
                  <div className="flex-1"><b className="block text-lg">{w.product}</b><span className="text-bm-muted">{w.doc}{w.until ? ` · do ${w.until}` : ''}</span></div>
                  <Badge tone={wTone[w.status]}>{wLabel[w.status]}</Badge>
                </li>
              ))}
            </ul>
          ) : <div className="mt-3"><Empty>Nie masz jeszcze gwarancji. Dodaj pierwszą ze zdjęcia faktury.</Empty></div>}
        </Card>
        <WarrantyForm onDone={load} />
      </div>
      <aside className="grid content-start gap-5">
        <Card>
          <Kicker>Twoje punkty</Kicker>
          <p className="mt-1 text-5xl font-black">{p.points.toLocaleString('pl-PL')} <span className="text-2xl">pkt</span></p>
          <p className="mt-1 text-bm-muted">+{p.lastAward} pkt w ostatnich 30 dniach</p>
          <ButtonLink href="/profil?tab=nagrody" className="mt-5 w-full">Wymień na nagrody</ButtonLink>
        </Card>
        <Card>
          <Kicker>Aktywne zamówienie</Kicker>
          {active ? (
            <>
              <p className="mt-1 text-xl font-black">{active.number}</p>
              <p className="text-bm-ink-2">{active.summary}</p>
              <div className="mt-3"><Badge tone="info">{orderLabel[active.status]}</Badge></div>
            </>
          ) : <p className="mt-1 text-bm-ink-2">Brak zamówień w realizacji.</p>}
          <ButtonLink href="/profil?tab=zamowienia" variant="ghost" className="mt-2 !px-0">Wszystkie zamówienia →</ButtonLink>
        </Card>
        <Card>
          <Kicker>Coś nie tak z towarem?</Kicker>
          <p className="mt-1 text-bm-ink-2">Zgłoś reklamację ze zdjęciami. Odpowiemy w aplikacji.</p>
          <ButtonLink href="/profil?tab=reklamacje" variant="secondary" className="mt-4 w-full">Zgłoś reklamację</ButtonLink>
        </Card>
      </aside>
    </div>
  );
}

function WarrantyForm({ onDone }: { onDone: () => void }) {
  const { profile } = useAuth();
  const [f, setF] = useState({ product: '', documentNo: '', purchaseDate: '' });
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setBusy(true); setMsg(null);
    const r = await submitWarranty(f, file, profile.id);
    setBusy(false);
    if (!r.ok) return setMsg({ tone: 'bad', text: r.error });
    setMsg({ tone: 'ok', text: 'Gwarancja wysłana do weryfikacji.' });
    setF({ product: '', documentNo: '', purchaseDate: '' }); setFile(null);
    (e.target as HTMLFormElement).reset();
    onDone();
  }
  return (
    <Card as="section">
      <h2 id="gwarancja" className="scroll-mt-24 text-2xl font-black">Zarejestruj gwarancję</h2>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field id="w-product" label="Produkt" value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} />
        <Field id="w-doc" label="Numer faktury lub paragonu" value={f.documentNo} onChange={(e) => setF({ ...f, documentNo: e.target.value })} />
        <Field id="w-date" label="Data zakupu" type="date" value={f.purchaseDate} onChange={(e) => setF({ ...f, purchaseDate: e.target.value })} />
        <div className="grid gap-1.5">
          <label htmlFor="w-file" className="text-sm font-medium text-bm-ink-2">Zdjęcie lub PDF faktury</label>
          <input id="w-file" type="file" accept="image/jpeg,image/png,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="h-13 rounded-[10px] border border-bm-line-3 bg-bm-surface px-3 py-3 text-[15px] file:mr-3 file:border-0 file:bg-bm-fill-2 file:px-3 file:py-1 file:font-bold" />
        </div>
        {msg ? <div className="sm:col-span-2"><Notice tone={msg.tone}>{msg.text}</Notice></div> : null}
        <div className="sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? 'Wysyłanie…' : 'Wyślij do weryfikacji'}</Button></div>
      </form>
    </Card>
  );
}
