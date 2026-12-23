'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

/** Klient przeglądarkowy z kluczem publicznym. Sesja w ciasteczkach, żeby serwer (proxy.ts) wpuszczał tylko zalogowanych. Null = tryb demonstracyjny. */
export function browserSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  client ??= createBrowserClient(url, key);
  return client;
}
