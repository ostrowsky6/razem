'use client';
import { validateSignUp, type SignUpErrors, type SignUpInput } from '@budmat/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { Field, Notice, btn } from '@/components/Field';

export function SignUpForm() {
  const { signUp } = useAuth();
  const router = useRouter();
  const [f, setF] = useState<SignUpInput>({ fullName: '', email: '', password: '', accountType: 'firma', companyName: '', nip: '', acceptTerms: false, marketing: false });
  const [errs, setErrs] = useState<SignUpErrors>({});
  const [err, setErr] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof SignUpInput>(k: K, v: SignUpInput[K]) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ve = validateSignUp(f);
    setErrs(ve);
    if (Object.keys(ve).length) return;
    setBusy(true); setErr(null);
    const r = await signUp(f);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    if (r.needsEmailConfirm) setSent(true); else router.replace('/program');
  }

  if (sent) return <Notice tone="ok">Sprawdź skrzynkę {f.email}. Kliknij link w wiadomości, żeby potwierdzić konto, a potem się zaloguj.</Notice>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <div role="radiogroup" aria-label="Rodzaj konta" className="grid grid-cols-2 gap-1 bg-bm-fill-2 p-1">
        {([['firma', 'Firma / wykonawca'], ['prywatne', 'Inwestor']] as const).map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={f.accountType === v} onClick={() => set('accountType', v)}
            className={`h-12 text-[15px] font-bold ${f.accountType === v ? 'bg-bm-navy text-white' : 'text-bm-ink-2 hover:bg-bm-fill'}`}>{l}</button>
        ))}
      </div>
      <Field id="fullName" label="Imię i nazwisko" autoComplete="name" value={f.fullName} onChange={(e) => set('fullName', e.target.value)} error={errs.fullName} />
      <Field id="email" label="E-mail" type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} error={errs.email} />
      <Field id="password" label="Hasło" type="password" autoComplete="new-password" hint="Co najmniej 8 znaków, litera i cyfra." value={f.password} onChange={(e) => set('password', e.target.value)} error={errs.password} />
      {f.accountType === 'firma' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="companyName" label="Nazwa firmy" autoComplete="organization" value={f.companyName} onChange={(e) => set('companyName', e.target.value)} error={errs.companyName} />
          <Field id="nip" label="NIP" inputMode="numeric" value={f.nip} onChange={(e) => set('nip', e.target.value)} error={errs.nip} />
        </div>
      ) : null}
      <label className="flex min-h-12 items-start gap-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--bm-accent)]" checked={f.acceptTerms} onChange={(e) => set('acceptTerms', e.target.checked)} aria-invalid={!!errs.acceptTerms} />
        <span>Akceptuję <Link href="/regulamin" className="font-bold text-bm-link" target="_blank">regulamin</Link> i <Link href="/prywatnosc" className="font-bold text-bm-link" target="_blank">politykę prywatności</Link>.</span>
      </label>
      {errs.acceptTerms ? <p role="alert" className="-mt-2 text-sm text-bm-bad-ink">{errs.acceptTerms}</p> : null}
      <label className="flex min-h-12 items-start gap-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--bm-accent)]" checked={f.marketing} onChange={(e) => set('marketing', e.target.checked)} />
        <span className="text-bm-ink-2">Chcę dostawać informacje o promocjach i wydarzeniach Budmat (opcjonalnie).</span>
      </label>
      {err ? <Notice tone="bad">{err}</Notice> : null}
      <button type="submit" disabled={busy} className={`${btn} bg-bm-accent text-bm-on-accent`}>{busy ? 'Zakładanie konta…' : f.accountType === 'firma' ? 'Dołącz do programu' : 'Załóż konto'}</button>
      <p className="text-[15px]">Masz już konto? <Link href="/logowanie" className="font-bold text-bm-link">Zaloguj się</Link></p>
    </form>
  );
}
