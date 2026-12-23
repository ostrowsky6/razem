'use client';
import { validateEmail } from '@budmat/core';
import { useState } from 'react';

import { btn, Field, Notice } from '@/components/Field';
import { browserSupabase } from '@/lib/supabase-browser';

export function DeleteAccountForm() {
  const sb = browserSupabase();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const em = validateEmail(email);
    if (em) return setError(em);
    if (!password) return setError('Podaj hasło.');
    if (!confirm) return setError('Zaznacz, że rozumiesz skutki usunięcia konta.');
    if (!sb) return setError('Wersja testowa: baza nie jest podłączona, więc nie ma czego usunąć.');
    setBusy(true);
    const { error: le } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (le) {
      setBusy(false);
      return setError('Nieprawidłowy e-mail lub hasło.');
    }
    const { error: de } = await sb.functions.invoke('delete-account', { method: 'POST' });
    await sb.auth.signOut();
    setBusy(false);
    if (de) return setError('Nie udało się usunąć konta. Spróbuj ponownie albo napisz do nas.');
    setDone(true);
  }

  if (done) return <div className="mt-8"><Notice tone="ok"><b>Konto usunięte.</b> Twoje konto i dane osobowe zostały usunięte.</Notice></div>;

  return (
    <form onSubmit={submit} noValidate className="chamfer-card mt-8 grid gap-5 bg-bm-surface p-7" aria-labelledby="form-h">
      <h2 id="form-h" className="text-xl font-black">Potwierdź, że to Twoje konto</h2>
      <Field id="del-email" label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Field id="del-pass" label="Hasło" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <label className="flex min-h-12 items-start gap-3">
        <input type="checkbox" className="mt-1 size-5 accent-[var(--bm-accent)]" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
        <span>Rozumiem, że usunięcia konta nie można cofnąć.</span>
      </label>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>
        {busy ? 'Usuwanie…' : 'Usuń konto na zawsze'}
      </button>
    </form>
  );
}
