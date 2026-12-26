import { useCallback, useState } from 'react';

import { demoProgram } from '@/data/demo';
import { myCompanyId, supabase } from '@/lib/supabase';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';

export type Warranty = { id: string; product: string; doc: string; status: 'active' | 'pending' | 'rejected'; until: string | null };
export type ProgramData = { points: number; lastAward: number; warranties: Warranty[] };

const pl = (d: string | null) => (d ? new Date(d).toLocaleDateString('pl-PL') : null);
const FRESH_MS = 30_000;

/** Wspólna pamięć: Start i Program pokazują te same dane od razu, bez podwójnych zapytań. */
let cache: { data: ProgramData; at: number; cid: string } | null = null;
let inflight: Promise<ProgramData> | null = null;

async function fetchProgram(): Promise<ProgramData> {
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const cid = await myCompanyId();
  const [c, l, w] = await Promise.all([
    supabase!.from('companies').select('points').eq('id', cid).maybeSingle(),
    supabase!.from('points_ledger').select('amount').eq('company_id', cid).gt('amount', 0).gte('created_at', since),
    supabase!.from('warranties').select('id, product, document_no, status, valid_until').eq('company_id', cid).order('created_at', { ascending: false }),
  ]);
  if (c.error || w.error) throw new Error('Nie udało się pobrać danych programu. Sprawdź połączenie i spróbuj ponownie.');
  const data = {
    points: c.data?.points ?? 0,
    lastAward: (l.data ?? []).reduce((s, r) => s + r.amount, 0),
    warranties: (w.data ?? []).map((r) => ({ id: r.id, product: r.product, doc: r.document_no, status: r.status, until: pl(r.valid_until) })),
  };
  cache = { data, at: Date.now(), cid };
  return data;
}

// Inne konto = inna firma: po zalogowaniu i wylogowaniu pamięć jest czyszczona.
supabase?.auth.onAuthStateChange((event) => { if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') cache = null; });

/** Po dodaniu gwarancji, wymianie punktów itp.: następne wejście pobierze świeże dane. */
export function invalidateProgram() { if (cache) cache.at = 0; }

/** Punkty i gwarancje własnej firmy (RLS) albo dane demonstracyjne. Odświeża się przy powrocie na ekran. */
export function useProgram(enabled: boolean) {
  const [data, setData] = useState<ProgramData | null>(supabase ? cache?.data ?? null : (demoProgram as ProgramData));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async (force = true) => {
    if (!enabled || !supabase) return;
    if (!force && cache && Date.now() - cache.at < FRESH_MS) { setData(cache.data); return; }
    try {
      inflight ??= fetchProgram().finally(() => { inflight = null; });
      setData(await inflight);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [enabled]);

  const reloadIfStale = useCallback(() => reload(false), [reload]);
  useLoadOnFocus(reloadIfStale);
  return { data, error, reload };
}
