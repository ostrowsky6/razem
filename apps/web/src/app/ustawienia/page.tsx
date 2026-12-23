import type { Metadata } from 'next';

import { ThemeSwitcher } from '@/components/ThemeSwitcher';

export const metadata: Metadata = { title: 'Ustawienia' };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-[1600px] px-6 py-12 lg:px-12">
      <h1 className="text-5xl font-black tracking-tight">Ustawienia</h1>
      <section aria-labelledby="look-h" className="chamfer-card mt-8 flex flex-col gap-4 bg-bm-surface p-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="look-h" className="text-xl font-bold">Wygląd aplikacji</h2>
          <p className="text-bm-muted">Systemowy dopasowuje się do ustawień komputera.</p>
        </div>
        <ThemeSwitcher />
      </section>
    </div>
  );
}
