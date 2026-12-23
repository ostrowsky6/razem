'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { useAuth } from '@/components/AuthProvider';

const nav = [
  { href: '/', label: 'Konferencja' },
  { href: '/program', label: 'Program' },
  { href: '/spolecznosc', label: 'Społeczność' },
  { href: '/oddzialy', label: 'Oddziały' },
  { href: '/profil', label: 'Profil' },
];

export function SiteHeader() {
  const path = usePathname();
  const { status, profile } = useAuth();
  const [open, setOpen] = useState(false);
  const initials = profile?.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  const active = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-bm-line bg-bm-surface/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-6 lg:px-12">
        <Link href="/" aria-label="Budmat razem więcej: strona główna" className="shrink-0">
          <img src="/logo.png" alt="Budmat" width={162} height={24} className="dark-hide h-6 w-auto" />
          <img src="/logo-dark.png" alt="" aria-hidden width={162} height={24} className="light-hide h-6 w-auto" />
        </Link>
        <nav aria-label="Główna nawigacja" className={`${status === 'signedIn' ? 'lg:flex' : ''} hidden items-center gap-1`}>
          {nav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined}
              className={`relative flex h-16 items-center px-4 text-[17px] ${active(n.href) ? 'font-bold text-bm-accent-ink' : 'text-bm-ink hover:text-bm-accent-ink'}`}>
              {n.label}
              {active(n.href) ? <span className="absolute inset-x-4 bottom-0 h-[3px] bg-bm-accent" /> : null}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {status === 'signedIn' ? (
            <Link href="/profil" aria-label={`Profil: ${profile?.fullName}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-bm-accent text-sm font-black text-bm-on-accent">{initials}</Link>
          ) : status === 'signedOut' ? (
            <>
              <Link href="/logowanie" className="hidden h-10 items-center px-3 font-bold text-bm-ink hover:text-bm-accent-ink sm:flex">Zaloguj się</Link>
              <Link href="/rejestracja" className="chamfer-btn hidden h-10 items-center bg-bm-accent px-6 text-[15px] font-bold text-bm-on-accent sm:flex">Dołącz do programu</Link>
            </>
          ) : null}
          <button type="button" aria-expanded={open} aria-controls="menu-mobile" onClick={() => setOpen(!open)} className={`${status === 'signedIn' ? 'flex' : 'hidden'} h-11 w-11 items-center justify-center rounded-lg border border-bm-line-3 lg:hidden`} aria-label="Menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
          </button>
        </div>
      </div>
      {open ? (
        <nav id="menu-mobile" aria-label="Menu" className="border-t border-bm-line bg-bm-surface px-6 py-3 lg:hidden">
          {nav.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={`block py-3 text-lg ${active(n.href) ? 'font-bold text-bm-accent-ink' : ''}`}>{n.label}</Link>)}
          {status === 'signedOut' ? <Link href="/logowanie" onClick={() => setOpen(false)} className="block py-3 text-lg font-bold">Zaloguj się</Link> : null}
        </nav>
      ) : null}
    </header>
  );
}
