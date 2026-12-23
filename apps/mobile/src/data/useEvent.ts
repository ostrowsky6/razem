import { useEffect, useState } from 'react';

import { demoEvent } from '@/data/demo';
import { supabase } from '@/lib/supabase';

export type EventData = { title: string; date: string; venue: string; registrationUrl: string | null; agenda: { time: string; title: string }[] };

const fallback: EventData = { ...demoEvent, registrationUrl: null };

/** Opublikowana konferencja z bazy (czytelna bez logowania) albo dane demonstracyjne. */
export function useEvent() {
  const [data, setData] = useState<EventData>(fallback);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    (async () => {
      const { data: e } = await supabase!
        .from('events').select('id, title, venue, date_label, starts_at, registration_url, agenda_items(starts_at, title, sort)')
        .eq('is_published', true).order('starts_at', { ascending: true, nullsFirst: false }).limit(1).maybeSingle();
      if (!alive || !e) return;
      const items = ((e.agenda_items ?? []) as { starts_at: string; title: string; sort: number }[]).sort((a, b) => a.sort - b.sort);
      const date = e.date_label ?? (e.starts_at ? new Date(e.starts_at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Termin wkrótce');
      setData({ title: e.title, venue: e.venue ?? '', date, registrationUrl: e.registration_url, agenda: items.map((a) => ({ time: a.starts_at.slice(0, 5), title: a.title })) });
    })();
    return () => { alive = false; };
  }, []);
  return data;
}
