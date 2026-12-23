import type { Metadata } from 'next';

import { BranchesView } from './BranchesView';

export const metadata: Metadata = { title: 'Oddziały' };

export default function Page() {
  return <BranchesView />;
}
