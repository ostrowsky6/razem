'use client';
import { useEffect, useMemo, useState } from 'react';

import { Button, ButtonLink, Card, Container, PageHead } from '@/components/ui';
import { demoBranches, listBranches, type Branch } from '@/lib/data';

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = (x: number) => (x * Math.PI) / 180;
  const d = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(d));
};
const route = (b: Branch) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat && b.lng ? `${b.lat},${b.lng}` : encodeURIComponent(b.address)}`;

export function BranchesView() {
  const [list, setList] = useState<Branch[]>(demoBranches);
  const [sel, setSel] = useState<string>(demoBranches[0].id);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  useEffect(() => { listBranches().then((l) => { setList(l); setSel((s) => (l.some((b) => b.id === s) ? s : l[0]?.id)); }); }, []);

  const sorted = useMemo(() => {
    if (!me) return list.map((b) => ({ b, d: null as number | null }));
    return list.map((b) => ({ b, d: b.lat && b.lng ? km(me, { lat: b.lat, lng: b.lng }) : null })).sort((x, y) => (x.d ?? 1e9) - (y.d ?? 1e9));
  }, [list, me]);
  const current = list.find((b) => b.id === sel) ?? list[0];
  const pts = list.filter((b) => b.lat && b.lng) as (Branch & { lat: number; lng: number })[];
  const box = current?.lat && current?.lng
    ? [current.lng - 0.06, current.lat - 0.035, current.lng + 0.06, current.lat + 0.035]
    : [Math.min(...pts.map((p) => p.lng)) - 0.1, Math.min(...pts.map((p) => p.lat)) - 0.08, Math.max(...pts.map((p) => p.lng)) + 0.1, Math.max(...pts.map((p) => p.lat)) + 0.08];
  const marker = current?.lat && current?.lng ? `&marker=${current.lat},${current.lng}` : '';
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${box.join(',')}&layer=mapnik${marker}`;

  function locate() {
    setGeoMsg(null);
    if (!navigator.geolocation) return setGeoMsg('Przeglądarka nie udostępnia lokalizacji.');
    navigator.geolocation.getCurrentPosition(
      (p) => { const m = { lat: p.coords.latitude, lng: p.coords.longitude }; setMe(m); const n = list.filter((b) => b.lat && b.lng).sort((a, b) => km(m, a as never) - km(m, b as never))[0]; if (n) setSel(n.id); },
      () => setGeoMsg('Nie udało się ustalić lokalizacji. Wybierz oddział z listy.'),
      { timeout: 10000 },
    );
  }

  return (
    <>
      <PageHead kicker="Oddziały" title="Budmat blisko Ciebie" lead="Pięć oddziałów na Mazowszu i Kujawach. Wybierz najbliższy i wyznacz trasę.">
        <Button variant="secondary" onClick={locate}>Znajdź najbliższy</Button>
      </PageHead>
      <Container className="grid gap-8 py-8 lg:grid-cols-[460px_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          {geoMsg ? <p role="status" className="rounded-xl bg-bm-warn-bg p-4 text-bm-warn-ink">{geoMsg}</p> : null}
          <ul className="grid gap-4">
            {sorted.map(({ b, d }) => (
              <li key={b.id}>
                <button onClick={() => setSel(b.id)} aria-pressed={sel === b.id}
                  className={`chamfer-card w-full bg-bm-surface p-6 text-left transition ${sel === b.id ? 'ring-2 ring-bm-accent' : 'hover:bg-bm-fill'}`}>
                  <b className="block text-lg leading-snug">{b.name}</b>
                  <span className="mt-1 block text-bm-ink-2">{b.address}</span>
                  <span className="mt-1 block text-sm text-bm-muted">{b.hours ?? 'Godziny otwarcia wkrótce'}{d != null ? ` · ${d.toFixed(0)} km` : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {current ? (
          <Card className="grid content-start gap-5 !p-0 overflow-hidden">
            <iframe title={`Mapa: ${current.name}`} src={mapSrc} className="h-[460px] w-full border-0" loading="lazy" />
            <div className="grid gap-4 px-6 pb-6 lg:px-8 lg:pb-8">
              <div>
                <h2 className="text-2xl font-black">{current.name}</h2>
                <p className="text-bm-ink-2">{current.address}</p>
                {!current.lat ? <p className="text-sm text-bm-muted">Pinezka na mapie pojawi się po uzupełnieniu współrzędnych.</p> : null}
              </div>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href={route(current)}>Wyznacz trasę</ButtonLink>
                {current.phone ? <ButtonLink href={`tel:${current.phone.replace(/\s/g, '')}`} variant="secondary">Zadzwoń {current.phone}</ButtonLink> : null}
              </div>
            </div>
          </Card>
        ) : null}
      </Container>
    </>
  );
}
