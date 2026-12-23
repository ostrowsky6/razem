'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Notice } from '@/components/Field';
import { Badge, Button, ButtonLink, Card, Container, Empty, Loading, PageHead } from '@/components/ui';
import {
  ago, answerQuestion, askQuestion, block, canAnswer, listQuestions, photoUrls, removeEntry, report, roleLabel,
  type Entry, type Filter, type Question, type ReportReason,
} from '@/lib/data';

const filters: { v: Filter; l: string }[] = [{ v: 'wszystkie', l: 'Wszystkie' }, { v: 'moje', l: 'Moje pytania' }, { v: 'otwarte', l: 'Bez odpowiedzi' }];
const reasons: { v: ReportReason; l: string }[] = [
  { v: 'spam', l: 'Spam lub reklama' }, { v: 'offensive', l: 'Obraźliwe treści' }, { v: 'false_info', l: 'Nieprawdziwe informacje' },
  { v: 'privacy', l: 'Dane osobowe' }, { v: 'other', l: 'Inny powód' },
];

export function CommunityView() {
  const { status, profile } = useAuth();
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const filter = (sp.get('filtr') as Filter) || 'wszystkie';
  const open = sp.get('pytanie');
  const [list, setList] = useState<Question[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const go = (q: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(q).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    router.push(`${path}${p.size ? `?${p}` : ''}`, { scroll: false });
  };
  const load = useCallback(async () => {
    const r = await listQuestions(filter, profile?.id ?? null);
    if (r.ok) { setList(r.data); setErr(null); } else setErr(r.error);
  }, [filter, profile?.id]);
  useEffect(() => { if (status !== 'loading') load(); }, [load, status]);

  const current = list?.find((q) => q.id === open) ?? null;
  const signedIn = status === 'signedIn';

  return (
    <>
      <PageHead kicker="Społeczność" title="Pytania i odpowiedzi" lead="Inwestorzy pytają, wykonawcy z programu Razem więcej odpowiadają.">
        {signedIn ? <Button onClick={() => setAsking(true)}>Zadaj pytanie</Button> : <ButtonLink href="/logowanie?dalej=/spolecznosc">Zaloguj się, aby zapytać</ButtonLink>}
      </PageHead>
      <Container className="py-8">
        <div role="tablist" aria-label="Filtr pytań" className="mb-6 flex flex-wrap gap-2">
          {filters.filter((f) => f.v !== 'moje' || signedIn).map((f) => (
            <button key={f.v} role="tab" aria-selected={filter === f.v} onClick={() => go({ filtr: f.v === 'wszystkie' ? null : f.v, pytanie: null })}
              className={`h-11 rounded-full px-5 text-[15px] font-bold ${filter === f.v ? 'bg-bm-navy text-white' : 'bg-bm-surface text-bm-ink-2 ring-1 ring-bm-line-3 hover:bg-bm-fill'}`}>{f.l}</button>
          ))}
          <Link href="/zasady" className="ml-auto flex h-11 items-center text-[15px] font-bold text-bm-link">Zasady społeczności</Link>
        </div>
        {asking && profile ? <AskForm onClose={() => setAsking(false)} onDone={(id) => { setAsking(false); load().then(() => go({ pytanie: id })); }} /> : null}
        {err ? <Notice tone="bad">{err}</Notice> : !list ? <Loading /> : current ? (
          <Thread q={current} onBack={() => go({ pytanie: null })} onChange={load} />
        ) : list.length ? (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {list.map((q) => (
              <li key={q.id}>
                <Card as="article" className="flex h-full flex-col gap-4">
                  <Author e={q} />
                  <p className="line-clamp-4 flex-1 text-lg font-bold leading-snug">{q.body}</p>
                  <div className="flex items-center justify-between gap-3">
                    {q.answersCount ? <Badge tone="ok">{q.answersCount} {q.answersCount === 1 ? 'odpowiedź' : 'odpowiedzi'}</Badge> : <Badge tone="warn">Bez odpowiedzi</Badge>}
                    <Button variant={canAnswer(profile?.role) && !q.answersCount ? 'primary' : 'secondary'} className="!min-h-11 !px-5" onClick={() => go({ pytanie: q.id })}>
                      {canAnswer(profile?.role) ? 'Odpowiedz' : 'Zobacz'}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        ) : <Empty>{filter === 'moje' ? 'Nie zadałeś jeszcze pytania.' : filter === 'otwarte' ? 'Wszystkie pytania mają odpowiedzi.' : 'Brak pytań. Zadaj pierwsze.'}</Empty>}
      </Container>
    </>
  );
}

function Author({ e }: { e: Entry }) {
  const initials = e.authorName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const expert = roleLabel(e.authorRole) !== 'Inwestor';
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-black ${expert ? 'bg-bm-navy text-white' : 'bg-bm-fill-2 text-bm-ink'}`}>{initials}</span>
      <span className="leading-tight"><b className="block">{e.authorName}</b><span className="text-sm text-bm-muted">{roleLabel(e.authorRole)} · {ago(e.createdAt)}</span></span>
    </div>
  );
}

function AskForm({ onClose, onDone }: { onClose: () => void; onDone: (id: string) => void }) {
  const { profile } = useAuth();
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setBusy(true); setErr(null);
    const r = await askQuestion(body, files, { id: profile.id, fullName: profile.fullName, role: profile.role });
    setBusy(false);
    if (r.ok) onDone(r.data); else setErr(r.error);
  }
  return (
    <Card as="section" className="mb-8">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <h2 className="text-2xl font-black">Zadaj pytanie</h2>
        <label htmlFor="ask-body" className="sr-only">Treść pytania</label>
        <textarea id="ask-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Opisz problem: rodzaj dachu, materiał, co się dzieje…"
          className="rounded-[10px] border border-bm-line-3 bg-bm-surface p-4 text-base" />
        <div className="grid gap-1.5">
          <label htmlFor="ask-files" className="text-sm font-medium text-bm-ink-2">Zdjęcia (do 3, opcjonalnie)</label>
          <input id="ask-files" type="file" accept="image/jpeg,image/png" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 3))}
            className="text-[15px] file:mr-3 file:h-11 file:border-0 file:bg-bm-fill-2 file:px-4 file:font-bold" />
        </div>
        <p className="text-sm text-bm-muted">Pytanie zobaczą wszyscy zalogowani. Nie wpisuj danych osobowych. Obowiązują <Link href="/zasady" className="font-bold text-bm-link">zasady społeczności</Link>.</p>
        {err ? <Notice tone="bad">{err}</Notice> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={busy}>{busy ? 'Wysyłanie…' : 'Opublikuj pytanie'}</Button>
          <Button variant="secondary" onClick={onClose}>Anuluj</Button>
        </div>
      </form>
    </Card>
  );
}

function Thread({ q, onBack, onChange }: { q: Question; onBack: () => void; onChange: () => Promise<void> }) {
  const { profile, status } = useAuth();
  const [photos, setPhotos] = useState<string[]>([]);
  const [body, setBody] = useState('');
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { photoUrls(q.photoPaths).then(setPhotos); }, [q.photoPaths]);
  const me = profile ? { id: profile.id, fullName: profile.fullName, role: profile.role } : null;

  async function answer(e: FormEvent) {
    e.preventDefault();
    if (!me) return;
    setBusy(true); setMsg(null);
    const r = await answerQuestion(q.id, body, me);
    setBusy(false);
    if (!r.ok) return setMsg({ tone: 'bad', text: r.error });
    setBody(''); await onChange();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid content-start gap-6">
        <button onClick={onBack} className="flex h-11 w-fit items-center gap-2 font-bold text-bm-link">← Wszystkie pytania</button>
        <Card as="article" className="grid gap-4">
          <Author e={q} />
          <h2 className="text-2xl font-black leading-snug">{q.body}</h2>
          {photos.length ? <div className="flex flex-wrap gap-3">{photos.map((u) => <img key={u} src={u} alt="Zdjęcie do pytania" className="h-40 w-40 rounded-xl object-cover" />)}</div> : null}
          {me ? <Actions e={q} kind="question" me={me.id} onChange={onChange} setMsg={setMsg} /> : null}
        </Card>
        <h3 className="text-xl font-black">{q.answers?.length ? `Odpowiedzi (${q.answers.length})` : 'Brak odpowiedzi'}</h3>
        {q.answers?.map((a) => (
          <Card key={a.id} as="article" className="grid gap-3">
            <Author e={a} />
            <p className="text-lg leading-relaxed">{a.body}</p>
            {me ? <Actions e={a} kind="answer" me={me.id} questionId={q.id} onChange={onChange} setMsg={setMsg} /> : null}
          </Card>
        ))}
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        {canAnswer(profile?.role) ? (
          <Card as="section">
            <form onSubmit={answer} noValidate className="grid gap-4">
              <label htmlFor="ans" className="text-xl font-black">Twoja odpowiedź</label>
              <textarea id="ans" rows={4} value={body} onChange={(e) => setBody(e.target.value)} className="rounded-[10px] border border-bm-line-3 bg-bm-surface p-4 text-base" />
              <Button type="submit" disabled={busy} className="w-fit">{busy ? 'Wysyłanie…' : 'Odpowiedz'}</Button>
            </form>
          </Card>
        ) : status === 'signedIn' ? <Notice tone="info">Odpowiadają wykonawcy z programu Razem więcej i doradcy Budmat.</Notice>
          : <Notice tone="info"><Link href="/logowanie?dalej=/spolecznosc" className="font-bold underline">Zaloguj się</Link>, żeby zadać pytanie lub odpowiedzieć.</Notice>}
      </div>
      <aside>
        <Card>
          <p className="text-sm font-bold text-bm-accent-ink">Masz podobny problem?</p>
          <p className="mt-1 text-bm-ink-2">Przyjdź do najbliższego oddziału Budmat. Doradcy pomogą dobrać materiały.</p>
          <ButtonLink href="/oddzialy" variant="ghost" className="mt-2 !px-0">Zobacz oddziały →</ButtonLink>
        </Card>
      </aside>
    </div>
  );
}

function Actions({ e, kind, me, questionId, onChange, setMsg }: {
  e: Entry; kind: 'question' | 'answer'; me: string; questionId?: string; onChange: () => Promise<void>;
  setMsg: (m: { tone: 'ok' | 'bad'; text: string } | null) => void;
}) {
  const [reporting, setReporting] = useState(false);
  const mine = e.authorId === me;
  const done = (r: { ok: boolean; error?: string }, ok: string) => setMsg(r.ok ? { tone: 'ok', text: ok } : { tone: 'bad', text: r.error ?? 'Coś poszło nie tak.' });
  if (mine) return (
    <div><button className="h-11 text-[15px] font-bold text-bm-accent-ink" onClick={async () => {
      if (!confirm(kind === 'question' ? 'Usunąć pytanie razem z odpowiedziami?' : 'Usunąć odpowiedź?')) return;
      const r = await removeEntry(kind, e.id); done(r, 'Usunięto.'); await onChange();
    }}>Usuń</button></div>
  );
  return (
    <div className="flex flex-wrap items-center gap-4 text-[15px]">
      {reporting ? (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Powód zgłoszenia">
          {reasons.map(({ v: why, l: label }) => (
            <button key={why} className="h-11 rounded-full px-4 font-bold ring-1 ring-bm-line-3 hover:bg-bm-fill" onClick={async () => {
              const r = await report(kind === 'question' ? { questionId: e.id } : { answerId: e.id }, why, me);
              setReporting(false); done(r, 'Dziękujemy. Moderator sprawdzi zgłoszenie w ciągu 24 godzin.');
            }}>{label}</button>
          ))}
          <button className="h-11 px-2 text-bm-muted" onClick={() => setReporting(false)}>Anuluj</button>
        </div>
      ) : <button className="h-11 font-bold text-bm-link" onClick={() => setReporting(true)}>Zgłoś</button>}
      {e.authorId ? (
        <button className="h-11 font-bold text-bm-muted hover:text-bm-ink" onClick={async () => {
          if (!confirm(`Zablokować ${e.authorName}? Nie zobaczysz więcej wpisów tej osoby.`)) return;
          const r = await block(e.authorId!, me); done(r, `Zablokowano ${e.authorName}.`); await onChange();
        }}>Zablokuj autora</button>
      ) : null}
    </div>
  );
}
