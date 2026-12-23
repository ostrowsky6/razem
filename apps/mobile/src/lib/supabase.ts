import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** false, dopóki w .env nie ma kluczy projektu Supabase. Aplikacja działa wtedy na danych demonstracyjnych. */
export const isSupabaseConfigured = Boolean(url && anonKey);

/** Każde zapytanie ma limit czasu: przy słabym zasięgu ekran pokazuje błąd z „Spróbuj ponownie”, zamiast wisieć. */
const TIMEOUT_MS = 15000;
const fetchWithTimeout: typeof fetch = (input, init) => {
  const ctrl = new AbortController();
  const outer = init?.signal;
  if (outer) outer.addEventListener('abort', () => ctrl.abort(), { once: true });
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t));
};

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      global: { fetch: fetchWithTimeout },
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

/** Id własnej firmy (funkcja my_company w bazie). Admin widzi w RLS wszystkie firmy, więc widoki „moje” filtrują po tym id. */
const NO_COMPANY = '00000000-0000-0000-0000-000000000000';
let companyCache: { uid: string; id: Promise<string> } | null = null;
export async function myCompanyId(): Promise<string> {
  if (!supabase) return NO_COMPANY;
  const uid = await myUserId();
  if (companyCache?.uid !== uid) {
    const id = Promise.resolve(supabase.rpc('my_company')).then(({ data, error }) => {
      if (error) { companyCache = null; return NO_COMPANY; }
      return (data as string | null) ?? NO_COMPANY;
    });
    companyCache = { uid, id };
  }
  return companyCache.id;
}
/** Po zmianie konta albo firmy (np. zatwierdzony wniosek) pobierz numer firmy od nowa. */
export function forgetCompany() { companyCache = null; }
supabase?.auth.onAuthStateChange(() => forgetCompany());
export async function myUserId(): Promise<string> {
  if (!supabase) return NO_COMPANY;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? NO_COMPANY;
}
