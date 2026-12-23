import { legalDocs } from '@budmat/core';
import { useLocalSearchParams } from 'expo-router';

import { BackHeader, Card, Screen, Text } from '@/ui';

export default function LegalDoc() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const d = legalDocs[doc as keyof typeof legalDocs] ?? legalDocs.prywatnosc;
  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title={d.title} fallback="/legal" />
      <Text variant="small" color="muted">Ostatnia aktualizacja: {d.updated}</Text>
      <Text color="ink2">{d.intro}</Text>
      {d.sections.map((s) => (
        <Card key={s.heading}>
          <Text variant="h3" accessibilityRole="header">{s.heading}</Text>
          {s.paragraphs.map((p) => <Text key={p} color="ink2">{p}</Text>)}
        </Card>
      ))}
    </Screen>
  );
}
