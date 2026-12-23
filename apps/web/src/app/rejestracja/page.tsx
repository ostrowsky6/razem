import type { Metadata } from 'next';

import { AuthShell } from '@/components/AuthShell';

import { SignUpForm } from './SignUpForm';

export const metadata: Metadata = { title: 'Rejestracja' };

export default function Page() {
  return (
    <AuthShell title="Załóż konto" lead="Konto prywatne jest dla inwestorów. Konto firmowe wysyła wniosek o dołączenie do programu.">
      <SignUpForm />
    </AuthShell>
  );
}
