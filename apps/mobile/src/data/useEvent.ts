import { conference2027, type ConferenceData } from '@budmat/core';
import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

export type EventData = ConferenceData;

/** Opublikowana konferencja z bazy albo dane z pakietu wspólnego (tryb demonstracyjny). */
export function useEvent() {
  const [data, setData] = useState<EventData>(conference2027);
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    (async () => {
      const { data: e } = await supabase!
        .from('events').select('id, title, venue, description, date_label, starts_at, registration_url, agenda_items(starts_at, title, description, sort)')
        .eq('is_published', true).order('starts_at', { ascending: true, nullsFirst: false }).limit(1).maybeSingle();
      if (!alive || !e) return;
      const items = ((e.agenda_items ?? []) as { starts_at: string; title: string; description: string | null; sort: number }[]).sort((a, b) => a.sort - b.sort);
      const date = e.date_label ?? (e.starts_at ? new Date(e.starts_at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Termin wkrótce');
      setData({
        title: e.title, venue: e.venue ?? '', date, description: e.description ?? '', registrationUrl: e.registration_url, startsAt: e.starts_at,
        agenda: items.map((a) => ({ time: a.starts_at.slice(0, 5), title: a.title, description: a.description })),
      });
    })();
    return () => { alive = false; };
  }, []);
  return data;
}
