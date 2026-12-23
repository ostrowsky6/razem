'use client';
import { validatePassword } from '@budmat/core';
import { useEffect, useState } from 'react';

import { btn, Field, Notice } from '@/components/Field';
import { browserSupabase } from '@/lib/supabase-browser';

export function NewPasswordForm() {
  const sb = browserSupabase();
  const [ready, setReady] = useState<'wait' | 'ok' | 'invalid'>('wait');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!sb) return setReady('invalid');
    // Link z e-maila zawiera token; klient zamienia go na sesję odzyskiwania hasła.
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) setReady('ok');
    });
    sb.auth.getSession().then(({ data: s }) => setReady(s.session ? 'ok' : 'invalid'));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const pe = validatePassword(pass);
    if (pe) return setError(pe);
    if (pass !== pass2) return setError('Hasła się różnią.');
    setError(null);
    setBusy(true);
    const { error: ue } = await sb!.auth.updateUser({ password: pass });
    setBusy(false);
    if (ue) return setError('Nie udało się zmienić hasła. Poproś o nowy link.');
    await sb!.auth.signOut();
    setDone(true);
  }

  if (done) return <div className="mt-8"><Notice tone="ok"><b>Hasło zmienione.</b> Wróć do aplikacji i zaloguj się nowym hasłem.</Notice></div>;
  if (ready === 'wait') return <p className="mt-8 text-bm-muted" role="status">Sprawdzam link…</p>;
  if (ready === 'invalid') {
    return (
      <div className="mt-8">
        <Notice tone="warn">Link wygasł albo jest nieprawidłowy. W aplikacji wybierz „Nie pamiętasz hasła?”, żeby dostać nowy.</Notice>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="chamfer-card mt-8 grid gap-5 bg-bm-surface p-7">
      <Field id="np1" label="Nowe hasło" type="password" autoComplete="new-password" hint="Co najmniej 8 znaków, litera i cyfra." value={pass} onChange={(e) => setPass(e.target.value)} />
      <Field id="np2" label="Powtórz hasło" type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>{busy ? 'Zapisywanie…' : 'Zapisz hasło'}</button>
    </form>
  );
}
