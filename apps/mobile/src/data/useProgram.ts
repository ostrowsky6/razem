import { useEffect, useState } from 'react';

import { demoProgram } from '@/data/demo';
import { myCompanyId, supabase } from '@/lib/supabase';

export type Warranty = { id: string; product: string; doc: string; status: 'active' | 'pending' | 'rejected'; until: string | null };
export type ProgramData = { points: number; lastAward: number; warranties: Warranty[] };

const pl = (d: string | null) => (d ? new Date(d).toLocaleDateString('pl-PL') : null);

/** Punkty i gwarancje firmy z bazy (RLS: tylko własna firma) albo dane demonstracyjne. */
export function useProgram(enabled: boolean) {
  const [data, setData] = useState<ProgramData | null>(supabase ? null : (demoProgram as ProgramData));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !supabase) return;
    let alive = true;
    (async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const cid = await myCompanyId();
      const [c, l, w] = await Promise.all([
        supabase!.from('companies').select('points').eq('id', cid).maybeSingle(),
        supabase!.from('points_ledger').select('amount').eq('company_id', cid).gt('amount', 0).gte('created_at', since),
        supabase!.from('warranties').select('id, product, document_no, status, valid_until').eq('company_id', cid).order('created_at', { ascending: false }),
      ]);
      if (!alive) return;
      if (c.error || w.error) return setError('Nie udało się pobrać danych programu. Sprawdź połączenie.');
      setData({
        points: c.data?.points ?? 0,
        lastAward: (l.data ?? []).reduce((s, r) => s + r.amount, 0),
        warranties: (w.data ?? []).map((r) => ({ id: r.id, product: r.product, doc: r.document_no, status: r.status, until: pl(r.valid_until) })),
      });
    })();
    return () => { alive = false; };
  }, [enabled]);

  return { data, error };
}
