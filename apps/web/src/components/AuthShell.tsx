import type { ReactNode } from 'react';

/** Układ stron konta: granatowy pas z hasłem programu + karta formularza. */
export function AuthShell({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-[1fr_1.1fr]">
      <div className="hidden flex-col justify-end gap-4 p-12 text-white lg:flex [background:radial-gradient(500px_320px_at_80%_70%,rgba(179,20,31,0.40),rgba(179,20,31,0)_70%),linear-gradient(115deg,#0F132B_0%,#1B2142_55%,#262C58_100%)]">
        <p className="text-sm font-bold text-[#FF9AA2]">Budmat razem więcej</p>
        <p className="max-w-md text-4xl font-black leading-tight">Punkty za zakupy, gwarancje z faktur i społeczność ekspertów.</p>
        <ul className="mt-2 grid gap-2 text-[#D5D9E8]">
          <li>• Karta wykonawcy z kodem QR do okazania w oddziale</li>
          <li>• Status zamówień i dostaw</li>
          <li>• Nagrody za zebrane punkty</li>
        </ul>
      </div>
      <div className="flex items-start justify-center px-6 py-12 lg:items-center">
        <div className="chamfer-card w-full max-w-[520px] bg-bm-surface p-8">
          <h1 className="text-4xl font-black tracking-tight">{title}</h1>
          {lead ? <p className="mt-2 text-bm-ink-2">{lead}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
