import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { complaintStatusLabel, listComplaints, type Complaint } from '@/data/loyalty';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { BackHeader, Badge, Button, Card, Empty, ErrorState, Loading, Notice, Screen, Text } from '@/ui';

const tone = (s: Complaint['status']) => (s === 'accepted' || s === 'resolved' ? 'ok' : s === 'rejected' ? 'bad' : s === 'in_review' ? 'info' : 'warn');

export default function ComplaintsScreen() {
  const [items, setItems] = useState<Complaint[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => listComplaints().then((r) => (r.ok ? (setItems(r.data), setError(null)) : setError(r.error))), []);
  useLoadOnFocus(load);

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Reklamacje" fallback="/" />
      <Button title="Zgłoś reklamację" onPress={() => router.push('/complaints/new')} />
      {error ? <ErrorState message={error} onRetry={load} /> : !items ? <Loading rows={2} /> : null}
      {items?.length === 0 ? <Empty title="Nie masz zgłoszonych reklamacji" text="Coś jest nie tak z towarem? Zgłoś to ze zdjęciami, odpowiemy w aplikacji." /> : null}
      {items?.map((x) => (
        <Card key={x.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text variant="bodyStrong" style={{ flex: 1 }}>{x.product}</Text>
            <Badge tone={tone(x.status)} text={complaintStatusLabel[x.status]} />
          </View>
          <Text variant="small" color="muted">
            {new Date(x.createdAt).toLocaleDateString('pl-PL')}{x.documentNo ? ` · ${x.documentNo}` : ''}{x.photos ? ` · zdjęcia: ${x.photos}` : ''}
          </Text>
          <Text color="ink2" numberOfLines={3}>{x.description}</Text>
          {x.response ? <Notice tone="info" title="Odpowiedź Budmat">{x.response}</Notice> : null}
        </Card>
      ))}
    </Screen>
  );
}
