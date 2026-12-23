import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Container, Loading } from '@/components/ui';

import { ProfileView } from './ProfileView';

export const metadata: Metadata = { title: 'Profil' };

export default function Page() {
  return <Suspense fallback={<Container><Loading /></Container>}><ProfileView /></Suspense>;
}
