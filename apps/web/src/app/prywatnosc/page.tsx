import { privacyPolicy } from '@budmat/core';
import type { Metadata } from 'next';

import { LegalDocument } from '@/components/LegalDocument';

export const metadata: Metadata = { title: privacyPolicy.title };

export default function Page() {
  return <LegalDocument doc={privacyPolicy} />;
}
