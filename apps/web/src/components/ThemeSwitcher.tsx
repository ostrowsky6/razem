'use client';

import type { ThemePreference } from '@budmat/theme';
import { useEffect, useState } from 'react';

const options: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
  { value: 'system', label: 'Systemowy' },
];

function apply(pref: ThemePreference) {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme-pref', pref);
}

export function ThemeSwitcher() {
  const [pref, setPref] = useState<ThemePreference>(() => {
    if (typeof document === 'undefined') return 'system';
    return (document.documentElement.getAttribute('data-theme-pref') as ThemePreference) || 'system';
  });

  useEffect(() => {
    apply(pref);
    if (pref !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  function choose(p: ThemePreference) {
    setPref(p);
    try {
      localStorage.setItem('bm-theme', p);
    } catch {}
  }

  return (
    <div role="radiogroup" aria-label="Wygląd aplikacji" className="grid w-full max-w-md grid-cols-3 gap-1 bg-bm-fill-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={pref === o.value}
          onClick={() => choose(o.value)}
          suppressHydrationWarning
          className={`h-11 text-[15px] font-bold transition-colors ${pref === o.value ? 'bg-bm-navy text-white' : 'text-bm-ink-2 hover:bg-bm-fill'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
