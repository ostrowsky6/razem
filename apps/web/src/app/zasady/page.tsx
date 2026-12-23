import { communityRules } from '@budmat/core';
import type { Metadata } from 'next';

import { LegalDocument } from '@/components/LegalDocument';

export const metadata: Metadata = { title: communityRules.title };

export default function Page() {
  return <LegalDocument doc={communityRules} />;
}
