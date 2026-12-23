import type { Branch } from '@/data/loyalty';

/** W przeglądarce mapy nie pokazujemy: lista oddziałów i przycisk „Nawiguj” wystarczą. */
export function BranchMap(_: { branches: Branch[]; selected?: string | null; onSelect: (id: string) => void }) {
  return null;
}
