import type { Metadata } from 'next';

import { ProgramView } from './ProgramView';

export const metadata: Metadata = { title: 'Program' };

export default function ProgramPage() {
  return <ProgramView />;
}
