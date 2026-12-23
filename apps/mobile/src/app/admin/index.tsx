import { space } from '@budmat/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { getOverview, type Overview } from '@/data/admin';
import { BackHeader, Card, ErrorState, Notice, Screen, TaskRow, Text } from '@/ui';

export default function AdminHome() {
  const [o, setO] = useState<Overview | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => getOverview().then((r) => (r.ok ? (setO(r.data), setErr(null)) : setErr(r.error))), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const n = (v?: number) => (v ? String(v) : undefined);
  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Panel Budmat" fallback="/" />
      {err ? <ErrorState message={err} onRetry={load} /> : null}
      <View style={{ gap: space[2] }}>
        <Text variant="h3" accessibilityRole="header">Do obsłużenia</Text>
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          <TaskRow icon="shield" title="Gwarancje" detail="Sprawdź fakturę, zatwierdź lub odrzuć" href="/admin/warranties" status={n(o?.warranties)} tone="warn" />
          <TaskRow icon="building" title="Wnioski do programu" detail="Nowe firmy: weryfikacja NIP" href="/admin/applications" status={n(o?.applications)} tone="warn" />
          <TaskRow icon="gift" title="Nagrody" detail="Przygotuj i oznacz jako gotowe do odbioru" href="/admin/rewards" status={n(o?.redemptions)} tone="warn" />
          <TaskRow icon="flag" title="Społeczność" detail="Zgłoszenia (do 24 h) i wszystkie pytania" href="/admin/community" status={n(o?.reports)} tone="bad" />
          <TaskRow icon="alert" title="Reklamacje" detail="Zmień stan i odpowiedz klientowi" href="/admin/complaints" status={n(o?.complaints)} tone="warn" last />
        </Card>
      </View>
      <View style={{ gap: space[2] }}>
        <Text variant="h3" accessibilityRole="header">Ludzie i punkty</Text>
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          <TaskRow icon="users" title="Wszystkie konta" detail={o ? `${o.users} kont · ${o.members} firm w programie` : 'Wykonawcy, dystrybutorzy, inwestorzy'} href="/admin/users" last />
        </Card>
      </View>
    </Screen>
  );
}
