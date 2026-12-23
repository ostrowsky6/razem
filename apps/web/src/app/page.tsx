import Link from 'next/link';

import { agenda } from '@/lib/demo';

export default function ConferencePage() {
  return (
    <>
      <section className="bg-[linear-gradient(115deg,#0F132B_0%,#1B2142_55%,#262C58_100%)] text-white">
        <div className="mx-auto flex max-w-[1600px] flex-col items-start gap-6 px-6 py-16 lg:px-12 lg:py-24">
          <span className="chamfer-btn bg-bm-accent px-4 py-1.5 text-sm font-bold">Nadchodzące wydarzenie</span>
          <h1 className="text-5xl font-black leading-none tracking-tight text-balance lg:text-7xl">
            Konferencja Budmat <span className="text-[#FF8A94]">razem więcej</span>
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-[#D5D9E8] lg:text-xl">
            Dzień nowości w ofercie, warsztatów dla wykonawców i spotkań ze społecznością Budmat.
          </p>
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            <div><dt className="text-sm text-[#AEB4CC]">Termin</dt><dd className="text-lg font-bold">[DATA WYDARZENIA]</dd></div>
            <div><dt className="text-sm text-[#AEB4CC]">Miejsce</dt><dd className="text-lg font-bold">Hotel Test, Serock</dd></div>
          </dl>
          <div className="flex flex-wrap gap-4">
            <Link href="/program#dolacz" className="chamfer-btn flex h-14 items-center bg-bm-accent px-9 text-lg font-bold">Zapisz się na konferencję</Link>
            <a href="#agenda" className="flex h-14 items-center border-2 border-white/80 px-8 text-lg font-medium">Zobacz agendę</a>
          </div>
        </div>
      </section>
      <section id="agenda" aria-labelledby="agenda-h" className="mx-auto max-w-[1600px] px-6 py-12 lg:px-12">
        <div className="chamfer-card bg-bm-surface p-8 lg:p-10">
          <h2 id="agenda-h" className="text-3xl font-black">Agenda</h2>
          <ol className="mt-4">
            {agenda.map((a) => (
              <li key={a.time} className="flex min-h-14 items-center gap-8 border-t border-bm-line first:border-t-0">
                <time className="w-16 text-lg font-bold text-bm-accent-ink">{a.time}</time>
                <span className="text-lg">{a.title}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
