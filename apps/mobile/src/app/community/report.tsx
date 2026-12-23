import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { reportEntry, type ReportReason } from '@/data/community';
import { BackHeader, Card, ListRow, Notice, Screen, Text } from '@/ui';

const reasons: { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam lub reklama' },
  { value: 'offensive', label: 'Treść obraźliwa lub wulgarna' },
  { value: 'false_info', label: 'Nieprawdziwe informacje' },
  { value: 'privacy', label: 'Dane osobowe innych osób' },
  { value: 'other', label: 'Inny powód' },
];

export default function ReportScreen() {
  const { questionId, answerId } = useLocalSearchParams<{ questionId?: string; answerId?: string }>();
  const { profile } = useAuth();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(reason: ReportReason) {
    if (!profile) return;
    const r = await reportEntry({ questionId, answerId }, reason, profile.id);
    if (!r.ok) return setError(r.error);
    setDone(true);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Zgłoś wpis" fallback="/community" />
      {done ? (
        <>
          <Notice tone="ok" title="Dziękujemy za zgłoszenie">Moderator sprawdzi wpis w ciągu 24 godzin. Wpis zgłoszony przez kilka osób znika od razu.</Notice>
          <ListRow title="Wróć do pytania" onPress={() => router.back()} />
        </>
      ) : (
        <>
          <Text color="ink2">Co jest nie tak z tym wpisem?</Text>
          <Card style={{ paddingVertical: 0 }}>
            {reasons.map((r) => <ListRow key={r.value} title={r.label} onPress={() => send(r.value)} />)}
          </Card>
          {error ? <Notice tone="bad">{error}</Notice> : null}
        </>
      )}
    </Screen>
  );
}
