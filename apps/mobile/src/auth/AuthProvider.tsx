import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizeNip, type SignUpInput } from '@budmat/core';
import type { Role } from '@budmat/theme';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { urls } from '@/lib/config';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  companyName: string | null;
};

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
  deleteAccount: () => Promise<Result>;
  applyToProgram: (companyName: string, nip: string) => Promise<Result>;
  marketing: boolean;
  setMarketing: (v: boolean) => Promise<Result>;
  verifySignupCode: (email: string, code: string) => Promise<Result>;
  resendSignupCode: (email: string) => Promise<Result>;
  resetWithCode: (email: string, code: string, password: string) => Promise<Result>;
  updateFullName: (fullName: string) => Promise<Result>;
  sendLoginCode: (email: string) => Promise<Result>;
  /** Tylko tryb demonstracyjny (bez bazy): wejście jednym dotknięciem jako wybrana rola. */
  signInDemo: (as: 'wykonawca' | 'klient' | 'admin') => Promise<void>;
  verifyLoginCode: (email: string, code: string) => Promise<Result>;
};

const AuthContext = createContext<AuthValue | null>(null);

/** Komunikaty Supabase zamienione na zrozumiałe zdania. */
/** Adres bez spacji i wielkich liter (autokorekta telefonu potrafi je dodać). */
const normEmail = (e: string) => e.trim().toLowerCase();

function plError(message: string | undefined): string {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login')) return 'Nieprawidłowy e-mail lub hasło.';
  if (m.includes('email not confirmed')) return 'Najpierw potwierdź adres e-mail kodem z wiadomości.';
  if (m.includes('expired') || m.includes('invalid') && m.includes('token')) return 'Kod jest nieprawidłowy albo wygasł. Wyślij nowy.';
  if (m.includes('already registered') || m.includes('already exists')) return 'Konto z tym adresem już istnieje. Zaloguj się.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Za dużo prób. Odczekaj chwilę i spróbuj ponownie.';
  if (m.includes('już w programie') || m.includes('zaloguj')) return message!;
  if (m.includes('duplicate key') && m.includes('pending')) return 'Masz już wniosek w weryfikacji.';
  if (m.includes('network') || m.includes('fetch') || m.includes('abort')) return 'Brak połączenia z internetem. Sprawdź zasięg i spróbuj ponownie.';
  return 'Coś poszło nie tak. Spróbuj ponownie.';
}

// ---------- tryb demonstracyjny (bez Supabase) ----------
const DEMO_KEY = 'bm-demo-account';
type DemoAccount = { profile: Profile; application: Application; signedIn: boolean; marketing?: boolean };

async function loadDemo(): Promise<DemoAccount | null> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_KEY);
    return raw ? (JSON.parse(raw) as DemoAccount) : null;
  } catch {
    return null;
  }
}
const saveDemo = (a: DemoAccount | null) => (a ? AsyncStorage.setItem(DEMO_KEY, JSON.stringify(a)) : AsyncStorage.removeItem(DEMO_KEY)).catch(() => {});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthValue['status']>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [application, setApplication] = useState<Application>(null);
  const [marketing, setMarketingState] = useState(false);

  const loaded = useRef<string | null>(null);
  const loadRemote = useCallback(async (uid: string, email: string, attempt = 0): Promise<void> => {
    if (!supabase) return;
    // Trzy zapytania naraz zamiast po kolei.
    const [p, a, cs] = await Promise.all([
      supabase.from('profiles').select('full_name, role, companies(name)').eq('id', uid).maybeSingle(),
      supabase.from('program_applications').select('status, company_name, nip').eq('user_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('consents').select('marketing').eq('user_id', uid).maybeSingle(),
    ]);
    if (p.error) {
      // Słaby zasięg: spróbuj jeszcze dwa razy; nigdy nie zgaduj roli z pustej odpowiedzi.
      if (attempt < 2) { await new Promise((r) => setTimeout(r, 1500)); return loadRemote(uid, email, attempt + 1); }
      if (loaded.current === uid) return;
    }
    const rel = p.data?.companies as unknown as { name: string } | { name: string }[] | null | undefined;
    const company = (Array.isArray(rel) ? rel[0]?.name : rel?.name) ?? null;
    const next: Profile = { id: uid, email, fullName: p.data?.full_name ?? email, role: (p.data?.role as Role) ?? 'klient', companyName: company };
    // Ten sam profil = bez przerysowania całej aplikacji.
    setProfile((cur) => (cur && JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
    const app = a.data ? { status: a.data.status, companyName: a.data.company_name, nip: a.data.nip } : null;
    setApplication((cur) => (JSON.stringify(cur) === JSON.stringify(app) ? cur : app));
    setMarketingState(!!cs.data?.marketing);
    loaded.current = uid;
    setStatus('signedIn');
  }, []);

  useEffect(() => {
    if (!supabase) {
      loadDemo().then((d) => {
        if (d?.signedIn) {
          setProfile(d.profile);
          setApplication(d.application);
          setMarketingState(!!d.marketing);
          setStatus('signedIn');
        } else setStatus('signedOut');
      });
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) loadRemote(u.id, u.email ?? '');
      else setStatus('signedOut');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      // Odświeżenie tokenu (co godzinę, po powrocie do aplikacji) nie zmienia profilu: bez ponownego pobierania.
      if (event === 'TOKEN_REFRESHED' && u && loaded.current === u.id) return;
      if (u) loadRemote(u.id, u.email ?? '');
      else {
        loaded.current = null;
        setProfile(null);
        setApplication(null);
        setStatus('signedOut');
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [loadRemote]);

  const signIn = useCallback<AuthValue['signIn']>(async (email, password) => {
    if (!supabase) {
      const d = await loadDemo();
      const acc: DemoAccount =
        d && d.profile.email === normEmail(email)
          ? { ...d, signedIn: true }
          : { profile: { id: 'demo', email: normEmail(email), fullName: email.split('@')[0], role: 'klient', companyName: null }, application: null, signedIn: true };
      await saveDemo(acc);
      setProfile(acc.profile);
      setApplication(acc.application);
      setStatus('signedIn');
      return { ok: true };
    }
    const { error } = await supabase.auth.signInWithPassword({ email: normEmail(email), password });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const signInDemo = useCallback<AuthValue['signInDemo']>(async (as) => {
    const people: Record<typeof as, Profile> = {
      wykonawca: { id: 'demo', email: 'piotr@dach-pol.pl', fullName: 'Piotr Ostrowski', role: 'wykonawca', companyName: 'Dach-Pol' },
      klient: { id: 'demo-inwestor', email: 'ewa.nowak@example.pl', fullName: 'Ewa Nowak', role: 'klient', companyName: null },
      admin: { id: 'demo-admin', email: 'admin@budmat.com', fullName: 'Piotr Ostrowski', role: 'admin', companyName: 'Budmat Bogdan Więcek' },
    };
    const acc: DemoAccount = { profile: people[as], application: null, signedIn: true };
    await saveDemo(acc);
    setProfile(acc.profile); setApplication(null); setStatus('signedIn');
  }, []);

  const signUp = useCallback<AuthValue['signUp']>(async (i) => {
    const firma = i.accountType === 'firma';
    const nip = normalizeNip(i.nip);
    if (!supabase) {
      const acc: DemoAccount = {
        profile: { id: 'demo', email: normEmail(i.email), fullName: i.fullName.trim(), role: 'klient', companyName: null },
        application: firma ? { status: 'pending', companyName: i.companyName.trim(), nip } : null,
        signedIn: true,
        marketing: i.marketing,
      };
      await saveDemo(acc);
      setProfile(acc.profile);
      setApplication(acc.application);
      setMarketingState(i.marketing);
      setStatus('signedIn');
      return { ok: true };
    }
    const { data, error } = await supabase.auth.signUp({
      email: normEmail(i.email),
      password: i.password,
      options: {
        data: {
          full_name: i.fullName.trim(),
          account_type: i.accountType,
          company_name: firma ? i.companyName.trim() : null,
          nip: firma ? nip : null,
          marketing: i.marketing,
        },
      },
    });
    if (error) return { ok: false, error: plError(error.message) };
    return { ok: true, needsEmailConfirm: !data.session };
  }, []);

  const resetPassword = useCallback<AuthValue['resetPassword']>(async (email) => {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.resetPasswordForEmail(normEmail(email), { redirectTo: urls.newPassword });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) {
      const d = await loadDemo();
      if (d) await saveDemo({ ...d, signedIn: false });
      setProfile(null);
      setApplication(null);
      setStatus('signedOut');
      return;
    }
    await supabase.auth.signOut();
  }, []);

  const deleteAccount = useCallback<AuthValue['deleteAccount']>(async () => {
    if (!supabase) {
      await saveDemo(null);
      setProfile(null);
      setApplication(null);
      setStatus('signedOut');
      return { ok: true };
    }
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error) return { ok: false, error: 'Nie udało się usunąć konta. Spróbuj ponownie później.' };
    await supabase.auth.signOut();
    return { ok: true };
  }, []);

  const applyToProgram = useCallback<AuthValue['applyToProgram']>(async (companyName, nip) => {
    const app: Application = { status: 'pending', companyName: companyName.trim(), nip: normalizeNip(nip) };
    if (!supabase) {
      const d = await loadDemo();
      if (d) await saveDemo({ ...d, application: app });
      setApplication(app);
      return { ok: true };
    }
    const { error } = await supabase.rpc('apply_to_program', { p_company_name: app.companyName, p_nip: app.nip });
    if (error) return { ok: false, error: plError(error.message) };
    setApplication(app);
    return { ok: true };
  }, []);

  const setMarketing = useCallback<AuthValue['setMarketing']>(async (v) => {
    if (!supabase) {
      const d = await loadDemo();
      if (d) await saveDemo({ ...d, marketing: v });
      setMarketingState(v);
      return { ok: true };
    }
    if (!profile) return { ok: false, error: 'Zaloguj się.' };
    const { error } = await supabase.from('consents').update({ marketing: v, updated_at: new Date().toISOString() }).eq('user_id', profile.id);
    if (error) return { ok: false, error: plError(error.message) };
    setMarketingState(v);
    return { ok: true };
  }, [profile]);

  const verifySignupCode = useCallback<AuthValue['verifySignupCode']>(async (email, code) => {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.verifyOtp({ email: normEmail(email), token: code.trim(), type: 'signup' });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const resendSignupCode = useCallback<AuthValue['resendSignupCode']>(async (email) => {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.resend({ type: 'signup', email: normEmail(email) });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const resetWithCode = useCallback<AuthValue['resetWithCode']>(async (email, code, password) => {
    if (!supabase) return { ok: true };
    const v = await supabase.auth.verifyOtp({ email: normEmail(email), token: code.trim(), type: 'recovery' });
    if (v.error) return { ok: false, error: plError(v.error.message) };
    const u = await supabase.auth.updateUser({ password });
    return u.error ? { ok: false, error: plError(u.error.message) } : { ok: true };
  }, []);

  /** Logowanie bez hasła: 6-cyfrowy kod z maila (jak w InPost). Tylko dla istniejących kont. */
  const sendLoginCode = useCallback<AuthValue['sendLoginCode']>(async (email) => {
    if (!supabase) return { ok: true };
    const { error } = await supabase.auth.signInWithOtp({ email: normEmail(email), options: { shouldCreateUser: false } });
    if (error && /signups? not allowed|not found|user/i.test(error.message)) return { ok: false, error: 'Nie ma konta z tym adresem. Załóż konto.' };
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const verifyLoginCode = useCallback<AuthValue['verifyLoginCode']>(async (email, code) => {
    if (!supabase) {
      const d = await loadDemo();
      const acc: DemoAccount = d && d.profile.email === normEmail(email) ? { ...d, signedIn: true }
        : { profile: { id: 'demo', email: normEmail(email), fullName: email.split('@')[0], role: 'klient', companyName: null }, application: null, signedIn: true };
      await saveDemo(acc); setProfile(acc.profile); setApplication(acc.application); setStatus('signedIn');
      return { ok: true };
    }
    const { error } = await supabase.auth.verifyOtp({ email: normEmail(email), token: code.trim(), type: 'email' });
    return error ? { ok: false, error: plError(error.message) } : { ok: true };
  }, []);

  const updateFullName = useCallback<AuthValue['updateFullName']>(async (fullName) => {
    const name = fullName.trim();
    if (name.length < 2) return { ok: false, error: 'Wpisz imię i nazwisko.' };
    if (!profile) return { ok: false, error: 'Zaloguj się ponownie.' };
    if (supabase) {
      const { error } = await supabase.from('profiles').update({ full_name: name }).eq('id', profile.id);
      if (error) return { ok: false, error: plError(error.message) };
    } else {
      const d = await loadDemo();
      if (d) await saveDemo({ ...d, profile: { ...d.profile, fullName: name } });
    }
    setProfile({ ...profile, fullName: name });
    return { ok: true };
  }, [profile]);

  const value = useMemo<AuthValue>(
    () => ({ status, profile, application, demo: !isSupabaseConfigured, signIn, signUp, resetPassword, signOut, deleteAccount, applyToProgram, marketing, setMarketing, verifySignupCode, resendSignupCode, resetWithCode, updateFullName, sendLoginCode, verifyLoginCode, signInDemo }),
    [status, profile, application, signIn, signUp, resetPassword, signOut, deleteAccount, applyToProgram, marketing, setMarketing, verifySignupCode, resendSignupCode, resetWithCode, updateFullName, sendLoginCode, verifyLoginCode, signInDemo],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth musi być użyty wewnątrz AuthProvider');
  return ctx;
}
