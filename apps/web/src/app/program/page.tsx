import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Program' };

const perks = [
  { title: 'Punkty za zakupy', body: 'Każda faktura z Budmat to punkty dla Twojej firmy.' },
  { title: 'Gwarancje z faktur', body: 'Rejestrujesz gwarancję na podstawie dokumentu sprzedaży.' },
  { title: 'Konta dla pracowników', body: 'Pracownicy zgłaszają zakupy na wspólne konto firmy.' },
];

export default function ProgramPage() {
  return (
    <>
      <section className="bg-[linear-gradient(180deg,var(--bm-header-from),var(--bm-header-to))]">
        <div className="mx-auto max-w-[1600px] px-6 py-12 lg:px-12">
          <p className="text-sm font-bold text-bm-accent-ink">Razem więcej</p>
          <h1 className="mt-1 text-5xl font-black tracking-tight lg:text-6xl">Program</h1>
          <p className="mt-3 max-w-3xl text-xl text-bm-ink-2">Program lojalnościowy Budmat dla wykonawców i firm.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-[1600px] gap-8 px-6 py-10 lg:grid-cols-[minmax(0,1fr)_480px] lg:px-12">
        <section aria-labelledby="perks-h" className="grid gap-6 sm:grid-cols-3">
          <h2 id="perks-h" className="sr-only">Co daje program</h2>
          {perks.map((p) => (
            <div key={p.title} className="chamfer-card bg-bm-surface p-7">
              <h3 className="text-xl font-black">{p.title}</h3>
              <p className="mt-2 text-bm-ink-2">{p.body}</p>
            </div>
          ))}
        </section>
        <aside id="dolacz" aria-labelledby="join-h" className="chamfer-card flex flex-col gap-4 bg-bm-surface p-8">
          <h2 id="join-h" className="text-2xl font-black">Dołącz do programu</h2>
          <p className="text-bm-ink-2">Załóż konto firmy i zacznij zbierać punkty. Rejestracja zajmuje kilka minut.</p>
          <Link href="/program#dolacz" aria-disabled className="chamfer-btn flex h-14 items-center justify-center bg-bm-accent text-lg font-bold text-white">
            Dołącz do programu
          </Link>
          <p className="text-sm text-bm-muted">Rejestracja zadziała po podłączeniu bazy danych (wersja testowa).</p>
        </aside>
      </div>
    </>
  );
}
