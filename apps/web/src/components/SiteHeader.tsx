import Link from 'next/link';

const nav = [
  { href: '/', label: 'Konferencja' },
  { href: '/program', label: 'Program' },
  { href: '/ustawienia', label: 'Ustawienia' },
];

export function SiteHeader() {
  return (
    <header className="border-b border-bm-line bg-bm-surface">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-8 px-6 lg:px-12">
        <Link href="/" aria-label="Budmat razem więcej: strona główna" className="shrink-0">
          {/* Dwie wersje logo: CSS pokazuje właściwą dla motywu */}
          <img src="/logo.png" alt="Budmat" width={162} height={24} className="h-6 w-auto dark-hide" />
          <img src="/logo-dark.png" alt="" aria-hidden width={162} height={24} className="h-6 w-auto light-hide" />
        </Link>
        <nav aria-label="Główna nawigacja" className="flex items-center gap-1 overflow-x-auto">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="flex h-16 items-center px-4 text-[17px] text-bm-ink hover:text-bm-accent-ink">
              {n.label}
            </Link>
          ))}
          <Link href="/program#dolacz" className="chamfer-btn ml-4 hidden h-10 items-center bg-bm-accent px-6 text-[15px] font-bold text-white sm:flex">
            Dołącz do programu
          </Link>
        </nav>
      </div>
    </header>
  );
}
