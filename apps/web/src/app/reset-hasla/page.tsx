import type { Metadata } from 'next';

import { AuthShell } from '@/components/AuthShell';

import { ResetForm } from './ResetForm';

export const metadata: Metadata = { title: 'Reset hasła' };

export default function Page() {
  return (
    <AuthShell title="Nie pamiętasz hasła?" lead="Wyślemy link do ustawienia nowego hasła.">
      <ResetForm />
    </AuthShell>
  );
}
