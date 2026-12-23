import type { Metadata } from 'next';
import { Suspense } from 'react';

import { AuthShell } from '@/components/AuthShell';

import { SignInForm } from './SignInForm';

export const metadata: Metadata = { title: 'Logowanie' };

export default function Page() {
  return (
    <AuthShell title="Zaloguj się" lead="Wejdź do programu Razem więcej.">
      <Suspense><SignInForm /></Suspense>
    </AuthShell>
  );
}
