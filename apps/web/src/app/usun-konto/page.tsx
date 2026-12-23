import { company } from '@budmat/core';
import type { Metadata } from 'next';

import { DeleteAccountForm } from './DeleteAccountForm';

export const metadata: Metadata = { title: 'Usuń konto', description: 'Usunięcie konta w aplikacji Budmat razem więcej i powiązanych danych.' };

export default function DeleteAccountPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-4xl font-black tracking-tight">Usuń konto</h1>
      <p className="mt-4 text-lg text-bm-ink-2">
        Tu usuniesz konto w aplikacji Budmat razem więcej bez instalowania aplikacji. W aplikacji zrobisz to w: Profil → Ustawienia konta → Usuń konto.
      </p>
      <section className="chamfer-card mt-8 bg-bm-surface p-7" aria-labelledby="co-h">
        <h2 id="co-h" className="text-xl font-black">Co usuwamy</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-bm-ink-2">
          <li>konto i dane logowania,</li>
          <li>dane profilu, zgody i ustawienia powiadomień,</li>
          <li>wnioski o dołączenie do programu.</li>
        </ul>
        <p className="mt-3 text-sm text-bm-muted">
          Dane osobowe usuwamy od razu z bazy i w ciągu 30 dni z kopii zapasowych. Punkty i gwarancje należą do firmy i zostają na jej koncie bez powiązania z Tobą. Dokumenty sprzedaży przechowujemy tak długo, jak wymagają przepisy.
        </p>
      </section>
      <DeleteAccountForm />
      <p className="mt-8 text-bm-ink-2">
        Nie możesz się zalogować? Napisz z adresu przypisanego do konta na{' '}
        <a className="font-bold text-bm-link underline" href={`mailto:${company.privacyEmail}?subject=Usuni%C4%99cie%20konta`}>{company.privacyEmail}</a>{' '}
        z tematem „Usunięcie konta”. Usuniemy je w ciągu 14 dni i potwierdzimy e-mailem.
      </p>
    </div>
  );
}
