import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Container, Loading } from '@/components/ui';

import { CommunityView } from './CommunityView';

export const metadata: Metadata = { title: 'Społeczność' };

export default function Page() {
  return <Suspense fallback={<Container><Loading /></Container>}><CommunityView /></Suspense>;
}
