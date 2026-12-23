import type { Metadata } from 'next';

import { NewPasswordForm } from './NewPasswordForm';

export const metadata: Metadata = { title: 'Nowe hasło', robots: { index: false } };

export default function NewPasswordPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-4xl font-black tracking-tight">Ustaw nowe hasło</h1>
      <NewPasswordForm />
    </div>
  );
}
