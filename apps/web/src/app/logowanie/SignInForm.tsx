'use client';
import { validateEmail } from '@budmat/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice, btn } from '@/components/Field';

export function SignInForm() {
  const { signIn, status, demo } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('dalej');
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/program';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (status === 'signedIn') router.replace(target); }, [status, router, target]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = validateEmail(email);
    if (ve) return setErr(ve);
    if (!password) return setErr('Wpisz hasło.');
    setBusy(true); setErr(null);
    const r = await signIn(email, password);
    setBusy(false);
    if (!r.ok) setErr(r.error);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {demo ? <Notice tone="info">Tryb demonstracyjny: wpisz dowolny e-mail i hasło.</Notice> : null}
      <Field id="email" label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field id="password" label="Hasło" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>{busy ? 'Logowanie…' : 'Zaloguj się'}</button>
      <div className="flex flex-wrap justify-between gap-3 text-[15px]">
        <Link href="/reset-hasla" className="font-bold text-bm-link">Nie pamiętasz hasła?</Link>
        <Link href="/rejestracja" className="font-bold text-bm-link">Załóż konto</Link>
      </div>
    </form>
  );
}
