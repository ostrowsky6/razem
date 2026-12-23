'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

/** Limit czasu zapytań: przy słabym łączu strona pokazuje błąd zamiast wisieć. */
const fetchWithTimeout: typeof fetch = (input, init) => {
  const ctrl = new AbortController();
  init?.signal?.addEventListener('abort', () => ctrl.abort(), { once: true });
  const t = setTimeout(() => ctrl.abort(), 15000);
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(t));
};

/** Klient przeglądarkowy z kluczem publicznym. Sesja w ciasteczkach, żeby serwer (proxy.ts) wpuszczał tylko zalogowanych. Null = tryb demonstracyjny. */
export function browserSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  client ??= createBrowserClient(url, key, { global: { fetch: fetchWithTimeout } });
  return client;
}
