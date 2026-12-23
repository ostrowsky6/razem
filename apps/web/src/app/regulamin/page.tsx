import { terms } from '@budmat/core';
import type { Metadata } from 'next';

import { LegalDocument } from '@/components/LegalDocument';

export const metadata: Metadata = { title: terms.title };

export default function Page() {
  return <LegalDocument doc={terms} />;
}
