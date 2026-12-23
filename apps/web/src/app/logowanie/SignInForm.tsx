'use client';
import { validateEmail } from '@budmat/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice, btn } from '@/components/Field';

type Mode = 'password' | 'code';

export function SignInForm() {
  const { signIn, sendLoginCode, verifyLoginCode, status, demo } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('dalej');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Pełne przeładowanie, żeby serwer (proxy) zobaczył świeże ciasteczka sesji.
  useEffect(() => { if (status === 'signedIn') { router.replace(target); router.refresh(); } }, [status, router, target]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    const ve = validateEmail(email);
    if (ve) return setErr(ve);
    setBusy(true);
    let r;
    if (mode === 'password') {
      if (!password) { setBusy(false); return setErr('Wpisz hasło.'); }
      r = await signIn(email, password);
    } else if (!sentTo) {
      r = await sendLoginCode(email);
      if (r.ok) setSentTo(email.trim());
    } else {
      if (!/^\d{6}$/.test(code)) { setBusy(false); return setErr('Wpisz 6 cyfr z maila.'); }
      r = await verifyLoginCode(sentTo, code);
    }
    setBusy(false);
    if (!r.ok) setErr(r.error);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {demo ? <Notice tone="info">Tryb demonstracyjny: wpisz dowolny e-mail i hasło albo 6 cyfr.</Notice> : null}
      <div role="radiogroup" aria-label="Sposób logowania" className="grid grid-cols-2 gap-1 bg-bm-fill-2 p-1">
        {([['password', 'Hasło'], ['code', 'Kod z maila']] as const).map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={mode === v} onClick={() => { setMode(v); setErr(null); }}
            className={`h-11 text-[15px] font-bold ${mode === v ? 'bg-bm-navy text-white' : 'text-bm-ink-2 hover:bg-bm-fill'}`}>{l}</button>
        ))}
      </div>
      <Field id="email" label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setSentTo(null); }} />
      {mode === 'password' ? (
        <Field id="password" label="Hasło" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      ) : sentTo ? (
        <>
          <Notice tone="info">Wysłaliśmy 6-cyfrowy kod na {sentTo}.</Notice>
          <Field id="code" label="Kod z maila" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="h-14 rounded-[10px] border border-bm-line-3 bg-bm-surface px-4 text-center text-2xl tracking-[0.5em] tabular-nums" />
        </>
      ) : null}
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>
        {busy ? 'Chwileczkę…' : mode === 'code' && !sentTo ? 'Wyślij kod' : 'Zaloguj się'}
      </button>
      {mode === 'code' && sentTo ? <button type="button" className="h-11 text-[15px] font-bold text-bm-link" onClick={() => { setSentTo(null); setCode(''); }}>Wyślij kod ponownie</button> : null}
      <div className="flex flex-wrap justify-between gap-3 text-[15px]">
        <Link href="/reset-hasla" className="font-bold text-bm-link">Nie pamiętasz hasła?</Link>
        <Link href="/rejestracja" className="font-bold text-bm-link">Załóż konto</Link>
      </div>
    </form>
  );
}
