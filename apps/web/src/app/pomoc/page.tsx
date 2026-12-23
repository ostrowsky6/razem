import { company } from '@budmat/core';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Pomoc i kontakt' };

const faq = [
  { q: 'Jak dołączyć do programu?', a: 'Załóż w aplikacji konto firmowe z nazwą firmy i NIP. Budmat sprawdzi wniosek i włączy firmę do programu.' },
  { q: 'Nie pamiętam hasła', a: 'Na ekranie logowania wybierz „Nie pamiętasz hasła?”. Wyślemy link do ustawienia nowego hasła.' },
  { q: 'Jak usunąć konto?', a: 'W aplikacji: Profil → Ustawienia konta → Usuń konto. Bez aplikacji: na stronie Usuń konto.' },
  { q: 'Gdzie są informacje o konferencji?', a: 'Na stronie głównej i w zakładce Konferencja w aplikacji. Nie potrzebujesz do tego konta.' },
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-black tracking-tight">Pomoc i kontakt</h1>
      <div className="chamfer-card mt-8 bg-bm-surface p-7">
        <h2 className="text-xl font-black">Napisz do nas</h2>
        <p className="mt-2 text-bm-ink-2">
          <a className="font-bold text-bm-link underline" href={`mailto:${company.supportEmail}`}>{company.supportEmail}</a>. Odpowiadamy w ciągu 14 dni.
        </p>
        <p className="mt-2 text-sm text-bm-muted">{company.name}, {company.address}, NIP {company.nip}</p>
      </div>
      <h2 className="mt-10 text-2xl font-black">Najczęstsze pytania</h2>
      <dl className="mt-4 grid gap-4">
        {faq.map((f) => (
          <div key={f.q} className="chamfer-card bg-bm-surface p-6">
            <dt className="font-bold">{f.q}</dt>
            <dd className="mt-1 text-bm-ink-2">{f.a}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 text-bm-ink-2">
        <Link className="text-bm-link underline" href="/prywatnosc">Polityka prywatności</Link> ·{' '}
        <Link className="text-bm-link underline" href="/regulamin">Regulamin</Link> ·{' '}
        <Link className="text-bm-link underline" href="/usun-konto">Usuń konto</Link>
      </p>
    </div>
  );
}
