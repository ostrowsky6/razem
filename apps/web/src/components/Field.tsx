'use client';
import type { InputHTMLAttributes } from 'react';

export function Field({ label, error, hint, id, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string | null; hint?: string; id: string }) {
  const desc = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-bm-ink-2">{label}</label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={desc}
        className={`h-13 rounded-[10px] border bg-bm-surface px-4 text-base text-bm-ink ${error ? 'border-bm-bad-ink' : 'border-bm-line-3'}`}
        {...rest}
      />
      {error ? <p id={`${id}-err`} role="alert" className="text-sm text-bm-bad-ink">{error}</p> : hint ? <p id={`${id}-hint`} className="text-sm text-bm-muted">{hint}</p> : null}
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'ok' | 'warn' | 'bad' | 'info'; children: React.ReactNode }) {
  const cls = { ok: 'bg-bm-ok-bg text-bm-ok-ink', warn: 'bg-bm-warn-bg text-bm-warn-ink', bad: 'bg-bm-bad-bg text-bm-bad-ink', info: 'bg-bm-info-bg text-bm-info-ink' }[tone];
  return <div role={tone === 'bad' ? 'alert' : 'status'} className={`rounded-xl p-4 ${cls}`}>{children}</div>;
}

export const btn = 'chamfer-btn flex h-13 w-full items-center justify-center px-6 text-base font-bold disabled:opacity-60';
