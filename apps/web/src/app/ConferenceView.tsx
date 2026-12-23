'use client';
import { budmatFacts, countdown, plural } from '@budmat/core';
import { memo, useEffect, useState } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { ButtonLink, Card, Container, Kicker } from '@/components/ui';
import { demoEvent, getEvent, type EventData } from '@/lib/data';

const icon = {
  date: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  place: <><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
};
function Fact({ kind, label, value }: { kind: keyof typeof icon; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#FF9AA2]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icon[kind]}</svg>
      </span>
      <span className="leading-tight"><span className="block text-[13px] text-[#AEB4CC]">{label}</span><b className="text-[17px]">{value}</b></span>
    </div>
  );
}

/** Licznik jako osobny komponent: co sekundę przerysowuje się tylko on, a nie cała strona. */
const Countdown = memo(function Countdown({ startsAt }: { startsAt: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = now ? countdown(startsAt, now) : null;
  if (!left) return null;
  const cells: [number, string, number][] = [
    [left.days, plural(left.days, 'dzień', 'dni', 'dni'), 1], [left.hours, plural(left.hours, 'godzina', 'godziny', 'godzin'), 1], [left.minutes, 'min', 2], [left.seconds, 's', 2],
  ];
  return (
    <div role="timer" aria-label={`Do konferencji zostało ${left.days} ${cells[0][1]} i ${left.hours} ${cells[1][1]}`} className="flex gap-3">
      {cells.map(([n, l, pad]) => (
        <div key={l} aria-hidden className="flex w-24 flex-col items-center rounded-2xl border border-white/15 bg-white/10 py-3">
          <b className="text-4xl font-extrabold tabular-nums">{String(n).padStart(pad, '0')}</b>
          <span className="text-sm text-[#C9CEDD]">{l}</span>
        </div>
      ))}
    </div>
  );
});

export function ConferenceView() {
  const { status, profile } = useAuth();
  const [e, setE] = useState<EventData>(demoEvent);
  useEffect(() => { getEvent().then(setE); }, []);
  const [open, setOpen] = useState<number | null>(0);
  const member = !!profile?.companyName;

  return (
    <>
      {/* Hero na stałym granatowym tle (wyjątek od tokenów, jak w makiecie). */}
      <header className="relative overflow-hidden text-white [background:radial-gradient(560px_360px_at_76%_58%,rgba(179,20,31,0.40),rgba(179,20,31,0)_70%),radial-gradient(700px_400px_at_0%_100%,rgba(47,122,204,0.22),rgba(47,122,204,0)_70%),linear-gradient(115deg,#0F132B_0%,#1B2142_55%,#262C58_100%)]">
        <Container className="flex min-h-[470px] flex-col items-start justify-between gap-10 py-14 lg:flex-row lg:items-center">
          <div className="relative flex max-w-[860px] flex-col items-start gap-6">
            <span className="chamfer-btn inline-flex h-[30px] items-center bg-[#B3141F] px-3.5 text-sm font-bold">Nadchodzące wydarzenie</span>
            <h1 className="text-5xl font-black leading-none tracking-tight lg:text-[72px]">
              <span className="font-light">Razem</span><br /><span className="font-black">więcej.</span>
            </h1>
            <p className="max-w-[600px] text-xl leading-relaxed text-[#D5D9E8]">Konferencja Budmat 2027. {e.description}</p>
            <Countdown startsAt={e.startsAt} />
            <div className="flex flex-wrap gap-8">
              <Fact kind="date" label="Termin" value={e.date} />
              <Fact kind="place" label="Miejsce" value={e.venue} />
            </div>
            <div className="mt-1 flex flex-wrap gap-4">
              {e.registrationUrl ? <ButtonLink href={e.registrationUrl}>Zapisz się na konferencję</ButtonLink> : <span className="chamfer-btn inline-flex min-h-12 items-center bg-white/10 px-7 font-bold text-[#D5D9E8]">Zapisy wkrótce</span>}
              <ButtonLink href="#agenda" variant="onDark">Zobacz agendę</ButtonLink>
            </div>
          </div>
          <div className="relative hidden h-[470px] w-[640px] shrink-0 xl:block" aria-hidden>
            <img src="/hero-house.svg" alt="" width={640} height={470} className="block" />
            <div className="absolute left-0 top-6 flex items-center gap-3 whitespace-nowrap rounded-2xl bg-bm-surface py-3 pl-3 pr-5 text-bm-ink shadow-[0_18px_40px_rgba(5,7,26,0.45)]">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bm-bad-bg text-bm-accent-ink"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg></span>
              <span className="leading-tight"><span className="block text-[13px] text-bm-muted">Za zakup dachu</span><b className="text-[17px]">+250 pkt</b></span>
            </div>
            <div className="absolute right-4 top-[400px] flex items-center gap-3 whitespace-nowrap rounded-2xl bg-bm-surface py-3 pl-3 pr-5 text-bm-ink shadow-[0_18px_40px_rgba(5,7,26,0.45)]">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bm-ok-bg text-bm-ok-ink"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg></span>
              <span className="leading-tight"><span className="block text-[13px] text-bm-muted">Gwarancja z faktury</span><b className="text-[17px]">Zarejestrowana</b></span>
            </div>
          </div>
        </Container>
      </header>

      <Container className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <Card as="section" className="flex flex-col self-start">
          <h2 id="agenda" className="scroll-mt-24 text-3xl font-black">Co przed nami</h2>
          <ol className="mt-3">
            {e.agenda.map((a, i) => (
              <li key={a.time + a.title} className={i ? 'border-t border-bm-line' : ''}>
                <button type="button" aria-expanded={open === i} aria-controls={`ag-${i}`} disabled={!a.description} onClick={() => setOpen(open === i ? null : i)}
                  className="flex min-h-16 w-full items-center gap-6 text-left">
                  <b className="w-16 shrink-0 text-xl tabular-nums text-bm-accent-ink">{a.time}</b>
                  <span className="flex-1 text-lg font-bold">{a.title}</span>
                  {a.description ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className={`shrink-0 text-bm-muted transition-transform duration-200 ${open === i ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg> : null}
                </button>
                {open === i && a.description ? <p id={`ag-${i}`} className="-mt-1 pb-5 pl-[88px] pr-8 text-bm-ink-2">{a.description}</p> : null}
              </li>
            ))}
          </ol>
        </Card>
        <aside className="flex flex-col gap-5">
          <Card>
            <Kicker>Razem więcej</Kicker>
            <p className="mt-1 text-[26px] font-black leading-tight">{member ? `${profile?.companyName} w programie` : 'Zbieraj punkty za zakupy i rejestruj gwarancje'}</p>
            <p className="mt-2 text-bm-ink-2">Dołącz do programu lojalnościowego dla wykonawców i firm. Punkty wymienisz na nagrody, a zamówienia śledzisz w aplikacji.</p>
            <ButtonLink href={member ? '/program' : status === 'signedIn' ? '/program#dolacz' : '/rejestracja'} className="mt-5 w-full">{member ? 'Przejdź do programu' : 'Dołącz do programu'}</ButtonLink>
          </Card>
          <Card>
            <Kicker>Społeczność</Kicker>
            <p className="mt-1 text-[22px] font-black leading-tight">Zadaj pytanie ekspertom</p>
            <p className="mt-2 text-bm-ink-2">Wykonawcy z programu odpowiadają na pytania inwestorów o dachy, rynny i elewacje.</p>
            <ButtonLink href="/spolecznosc" variant="ghost" className="mt-3 !px-0">Przejdź do społeczności →</ButtonLink>
          </Card>
          <Card>
            <Kicker>Oddziały</Kicker>
            <p className="mt-1 text-[22px] font-black leading-tight">Najbliższy Budmat</p>
            <p className="mt-2 text-bm-ink-2">Płock, Nowe Boryszewo, Gostynin, Sierpc i Włocławek.</p>
            <ButtonLink href="/oddzialy" variant="ghost" className="mt-3 !px-0">Zobacz oddziały →</ButtonLink>
          </Card>
        </aside>
      </Container>
      <Container className="pb-4">
        <h2 className="text-3xl font-light">Dlaczego <b className="font-black">Budmat?</b></h2>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {budmatFacts.map((f) => (
            <li key={f.value} className="chamfer-card bg-bm-surface p-6"><b className="block text-3xl font-black">{f.value}</b><span className="text-bm-muted">{f.label}</span></li>
          ))}
        </ul>
      </Container>
    </>
  );
}
