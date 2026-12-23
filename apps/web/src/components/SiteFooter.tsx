import { company } from '@budmat/core';
import Link from 'next/link';

const links = [
  { href: '/pomoc', label: 'Pomoc i kontakt' },
  { href: '/prywatnosc', label: 'Polityka prywatności' },
  { href: '/regulamin', label: 'Regulamin' },
  { href: '/usun-konto', label: 'Usuń konto' },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-bm-line bg-bm-surface">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-6 py-8 lg:px-12">
        <p className="text-sm text-bm-muted">© {company.name}</p>
        <nav aria-label="Informacje" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 text-sm text-bm-ink-2 hover:text-bm-accent-ink">{l.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
