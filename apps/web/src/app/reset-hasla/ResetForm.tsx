'use client';
import { validateEmail } from '@budmat/core';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice, btn } from '@/components/Field';

export function ResetForm() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = validateEmail(email);
    if (ve) return setErr(ve);
    setBusy(true); setErr(null);
    const r = await resetPassword(email);
    setBusy(false);
    if (r.ok) setSent(true); else setErr(r.error);
  }

  if (sent) return <Notice tone="ok">Jeśli konto {email} istnieje, wysłaliśmy na nie link do zmiany hasła.</Notice>;
  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <Field id="email" label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>{busy ? 'Wysyłanie…' : 'Wyślij link'}</button>
      <Link href="/logowanie" className="text-[15px] font-bold text-bm-link">Wróć do logowania</Link>
    </form>
  );
}
