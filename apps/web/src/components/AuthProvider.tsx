'use client';
import { normalizeNip, type SignUpInput } from '@budmat/core';
import type { Role } from '@budmat/theme';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { browserSupabase } from '@/lib/supabase-browser';

export type Profile = { id: string; email: string; fullName: string; role: Role; companyName: string | null };
export type Application = { status: 'pending' | 'approved' | 'rejected'; companyName: string; nip: string } | null;
type Result = { ok: true; needsEmailConfirm?: boolean } | { ok: false; error: string };

type AuthValue = {
  status: 'loading' | 'signedOut' | 'signedIn';
  profile: Profile | null;
  application: Application;
  demo: boolean;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (input: SignUpInput) => Promise<Result>;
  resetPassword: (email: string) => Promise<Result>;
  signOut: () => Promise<void>;
  applyToProgram: (companyName: string, nip: string) => Promise<Result>;
  reload: () => void;
  sendLoginCode: (email: string) => Promise<Result>;
  verifyLoginCode: (email: string, code: string) => Promise<Result>;
};

const Ctx = createContext<AuthValue | null>(null);
const DEMO_KEY = 'bm-web-demo';

/** Adres bez spacji i wielkich liter (autokorekta telefonu potrafi je dodać). */
const normEmail = (e: string) => e.trim().toLowerCase();

export function plError(message?: string) {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login')) return 'Nieprawidłowy e-mail lub hasło.';
  if (m.includes('email not confirmed')) return 'Najpierw potwierdź adres e-mail linkiem z wiadomości.';
  if (m.includes('already registered') || m.includes('already exists')) return 'Konto z tym adresem już istnieje. Zaloguj się.';
  if (m.includes('expired') || (m.includes('invalid') && m.includes('token'))) return 'Kod jest nieprawidłowy albo wygasł. Wyślij nowy.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Za dużo prób. Odczekaj chwilę i spróbuj ponownie.';
  if (m.includes('już w programie')) return 'Twoje konto jest już w programie.';
  if (m.includes('duplicate key')) return 'Masz już wniosek w weryfikacji.';
  if (m.includes('fetch') || m.includes('abort') || m.includes('network')) return 'Brak połączenia z internetem.';
  return 'Coś poszło nie tak. Spróbuj ponownie.';
}

type Demo = { profile: Profile; application: Application };
const readDemo = (): Demo | null => {
  try { return JSON.parse(localStorage.getItem(DEMO_KEY) ?? 'null'); } catch { return null; }
};
const writeDemo = (d: Demo | null) => {
  try { if (d) localStorage.setItem(DEMO_KEY, JSON.stringify(d)); else localStorage.removeItem(DEMO_KEY); } catch {}
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const sb = browserSupabase();
  const [status, setStatus] = useState<AuthValue['status']>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [application, setApplication] = useState<Application>(null);
  const [tick, setTick] = useState(0);

  const loadRemote = useCallback(async (uid: string, email: string) => {
    if (!sb) return;
    const { data: p } = await sb.from('profiles').select('full_name, role, companies(name)').eq('id', uid).maybeSingle();
    const { data: a } = await sb.from('program_applications').select('status, company_name, nip').eq('user_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle();
    const rel = p?.companies as unknown as { name: string } | { name: string }[] | null | undefined;
    setProfile({ id: uid, email, fullName: p?.full_name ?? email, role: (p?.role as Role) ?? 'klient', companyName: (Array.isArray(rel) ? rel[0]?.name : rel?.name) ?? null });
    setApplication(a ? { status: a.status, companyName: a.company_name, nip: a.nip } : null);
    setStatus('signedIn');
  }, [sb]);

  useEffect(() => {
    if (!sb) {
      const d = readDemo();
      if (d) { setProfile(d.profile); setApplication(d.application); setStatus('signedIn'); } else setStatus('signedOut');
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) loadRemote(u.id, u.email ?? ''); else setStatus('signedOut');
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      // Odświeżenie tokenu nie zmienia profilu: bez ponownego pobierania i przerysowania strony.
      if (event === 'TOKEN_REFRESHED') return;
      if (u) loadRemote(u.id, u.email ?? '');
      else { setProfile(null); setApplication(null); setStatus('signedOut'); }
    });
    return () => sub.subscription.unsubscribe();
  }, [sb, loadRemote, tick]);

  const signIn = useCallback<AuthValue['signIn']>(async (email, password) => {
    if (!sb) {
      const d = readDemo();
      const acc: Demo = d && d.profile.email === normEmail(email) ? d : { profile: { id: 'demo', email: normEmail(email), fullName: email.split('@')[0], role: 'klient', companyName: null }, application: null };
      writeDemo(acc); setProfile(acc.profile); setApplication(acc.application); setStatus('signedIn');
      return { ok: true };
    }
    const { error } = await sb.auth.signInWithPassword({ email: normEmail(email), password });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, [sb]);

  const signUp = useCallback<AuthValue['signUp']>(async (i) => {
    const firma = i.accountType === 'firma';
    const nip = normalizeNip(i.nip);
    if (!sb) {
      const acc: Demo = { profile: { id: 'demo', email: normEmail(i.email), fullName: i.fullName.trim(), role: 'klient', companyName: null }, application: firma ? { status: 'pending', companyName: i.companyName.trim(), nip } : null };
      writeDemo(acc); setProfile(acc.profile); setApplication(acc.application); setStatus('signedIn');
      return { ok: true };
    }
    const { data, error } = await sb.auth.signUp({
      email: normEmail(i.email), password: i.password,
      options: { emailRedirectTo: `${location.origin}/logowanie`, data: { full_name: i.fullName.trim(), account_type: i.accountType, company_name: firma ? i.companyName.trim() : null, nip: firma ? nip : null, marketing: i.marketing } },
    });
    if (error) return { ok: false, error: plError(error.message) };
    return { ok: true, needsEmailConfirm: !data.session };
  }, [sb]);

  const resetPassword = useCallback<AuthValue['resetPassword']>(async (email) => {
    if (!sb) return { ok: true };
    const { error } = await sb.auth.resetPasswordForEmail(normEmail(email), { redirectTo: `${location.origin}/nowe-haslo` });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, [sb]);

  const signOut = useCallback(async () => {
    if (!sb) { writeDemo(null); setProfile(null); setApplication(null); setStatus('signedOut'); return; }
    await sb.auth.signOut();
  }, [sb]);

  const applyToProgram = useCallback<AuthValue['applyToProgram']>(async (companyName, nip) => {
    const app: Application = { status: 'pending', companyName: companyName.trim(), nip: normalizeNip(nip) };
    if (!sb) { const d = readDemo(); if (d) writeDemo({ ...d, application: app }); setApplication(app); return { ok: true }; }
    const { error } = await sb.rpc('apply_to_program', { p_company_name: app.companyName, p_nip: app.nip });
    if (error) return { ok: false, error: plError(error.message) };
    setApplication(app);
    return { ok: true };
  }, [sb]);

  const sendLoginCode = useCallback<AuthValue['sendLoginCode']>(async (email) => {
    if (!sb) return { ok: true };
    const { error } = await sb.auth.signInWithOtp({ email: normEmail(email), options: { shouldCreateUser: false } });
    if (error && /signups? not allowed|not found|user/i.test(error.message)) return { ok: false, error: 'Nie ma konta z tym adresem. Załóż konto.' };
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, [sb]);

  const verifyLoginCode = useCallback<AuthValue['verifyLoginCode']>(async (email, code) => {
    if (!sb) return signIn(email, 'demo');
    const { error } = await sb.auth.verifyOtp({ email: normEmail(email), token: code.trim(), type: 'email' });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, [sb, signIn]);

  const value = useMemo<AuthValue>(() => ({ status, profile, application, demo: !sb, signIn, signUp, resetPassword, signOut, applyToProgram, sendLoginCode, verifyLoginCode, reload: () => setTick((t) => t + 1) }),
    [status, profile, application, sb, signIn, signUp, resetPassword, signOut, applyToProgram, sendLoginCode, verifyLoginCode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth poza AuthProvider');
  return c;
}
