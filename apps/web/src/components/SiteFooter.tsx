import { company } from '@budmat/core';
import Link from 'next/link';

const SIG = 'M0 24 L24 0 L28 0 L55.8 27.8 L65.3 27.8 L37.5 0 L50.5 0 L74 23.5 L74 37 L52 37 L26.25 11.25 L9.7 27.8 L18 27.8 L25.3 20.5 L32 27 L32 37 L0 37 Z';

/** Stopka na stałym granatowym tle (jak w makiecie, w obu motywach). */
export function SiteFooter() {
  const col = (title: string, links: { href: string; label: string }[]) => (
    <div className="flex flex-col gap-3">
      <b className="text-white">{title}</b>
      {links.map((l) => <Link key={l.href + l.label} href={l.href} className="text-[#C9CEDD] hover:text-white">{l.label}</Link>)}
    </div>
  );
  return (
    <footer className="mt-16 bg-[#0F132B] text-[#C9CEDD]">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr] lg:px-12">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 74 37" width="54" aria-hidden><path d={SIG} fill="#E23A45" /></svg>
            <span className="leading-tight"><b className="block text-[22px] text-white">Budmat</b><span className="text-[15px] font-bold text-[#FF9AA2]">razem więcej</span></span>
          </div>
          <p className="max-w-md leading-relaxed">Program lojalnościowy dla wykonawców i firm: punkty za zakupy, nagrody, gwarancje z faktur i społeczność ekspertów.</p>
        </div>
        {col('Aplikacja', [{ href: '/', label: 'Konferencja' }, { href: '/program', label: 'Program' }, { href: '/spolecznosc', label: 'Społeczność' }, { href: '/oddzialy', label: 'Oddziały' }])}
        {col('Pomoc', [{ href: '/regulamin', label: 'Regulamin' }, { href: '/prywatnosc', label: 'Polityka prywatności' }, { href: '/zasady', label: 'Zasady społeczności' }, { href: '/pomoc', label: 'Pomoc i kontakt' }, { href: '/usun-konto', label: 'Usuń konto' }])}
        <div className="flex flex-col gap-3">
          <b className="text-white">Kontakt</b>
          <a href={`mailto:${company.supportEmail}`} className="hover:text-white">{company.supportEmail}</a>
          <span>{company.name}</span>
          <span>{company.address}</span>
        </div>
      </div>
      <div className="mx-auto max-w-[1600px] border-t border-white/10 px-6 py-6 text-sm lg:px-12">© 2026 {company.name}</div>
    </footer>
  );
}
