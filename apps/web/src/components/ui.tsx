import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** Elementy wyglądu wersji webowej (wzór: makieta „Budmat razem więcej”). Kolory tylko z tokenów bm-*. */

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1600px] px-6 lg:px-12 ${className}`}>{children}</div>;
}

export function Card({ children, className = '', as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' | 'aside' }) {
  return <Tag className={`chamfer-card bg-bm-surface p-6 lg:p-8 ${className}`}>{children}</Tag>;
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'onDark' | 'danger';
const vcls: Record<Variant, string> = {
  primary: 'bg-bm-accent text-bm-on-accent hover:brightness-110',
  secondary: 'border-2 border-bm-ink text-bm-ink hover:bg-bm-fill',
  ghost: 'text-bm-link hover:underline',
  onDark: 'border-2 border-white text-white hover:bg-white/10',
  danger: 'border-2 border-bm-accent-ink text-bm-accent-ink hover:bg-bm-bad-bg',
};
const base = 'chamfer-btn inline-flex min-h-12 items-center justify-center gap-2 px-7 text-base font-bold transition disabled:cursor-not-allowed disabled:opacity-50';

export function ButtonLink({ href, children, variant = 'primary', className = '' }: { href: string; children: ReactNode; variant?: Variant; className?: string }) {
  const external = href.startsWith('http');
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${base} ${vcls[variant]} ${className}`}>{children}</a>
  ) : (
    <Link href={href} className={`${base} ${vcls[variant]} ${className}`}>{children}</Link>
  );
}

export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`${base} ${vcls[variant]} ${className}`} {...rest}>{children}</button>;
}

export type Tone = 'ok' | 'warn' | 'info' | 'bad' | 'accent' | 'navy';
const tcls: Record<Tone, string> = {
  ok: 'bg-bm-ok-bg text-bm-ok-ink', warn: 'bg-bm-warn-bg text-bm-warn-ink', info: 'bg-bm-info-bg text-bm-info-ink', bad: 'bg-bm-bad-bg text-bm-bad-ink',
  accent: 'bg-bm-accent text-bm-on-accent', navy: 'bg-bm-navy text-white',
};
export function Badge({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-sm font-bold ${tcls[tone]}`}>{children}</span>;
}

/** Jasny pasek nagłówka podstrony (jak „Program” i „Społeczność” w makiecie). */
export function PageHead({ kicker, title, lead, children }: { kicker?: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section className="bg-[linear-gradient(180deg,var(--bm-header-from),var(--bm-header-to))]">
      <Container className="flex flex-col gap-6 py-12 lg:flex-row lg:items-end lg:justify-between lg:py-14">
        <div>
          {kicker ? <p className="text-sm font-bold text-bm-accent-ink">{kicker}</p> : null}
          <h1 className="mt-1 text-5xl font-black tracking-tight lg:text-6xl">{title}</h1>
          {lead ? <div className="mt-3 max-w-3xl text-xl text-bm-ink-2">{lead}</div> : null}
        </div>
        {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
      </Container>
    </section>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-sm font-bold text-bm-accent-ink">{children}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-bm-fill p-6 text-bm-ink-2">{children}</p>;
}

export function Loading() {
  return <p role="status" className="py-8 text-bm-muted">Wczytywanie…</p>;
}
