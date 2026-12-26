import { space } from '@budmat/theme';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { listOrders, orderStatusLabel, type Order } from '@/data/loyalty';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { BackHeader, Badge, Card, Empty, ErrorState, Loading, Notice, Screen, Text } from '@/ui';

const orderTone = (s: Order['status']) => (s === 'delivered' ? 'ok' : s === 'cancelled' ? 'bad' : s === 'shipping' || s === 'ready' ? 'accent' : 'info');

export default function OrdersScreen() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => listOrders().then((r) => (r.ok ? (setOrders(r.data), setError(null)) : setError(r.error))), []);
  useLoadOnFocus(load);

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Zamówienia" fallback="/" />
      {error ? <ErrorState message={error} onRetry={load} /> : !orders ? <Loading /> : null}
      {orders?.length === 0 ? <Empty title="Nie masz jeszcze zamówień" text="Tu zobaczysz zamówienia złożone w Budmat: status, planowaną dostawę i historię zmian." action={{ title: 'Znajdź oddział', onPress: () => router.push('/branches') }} /> : null}
      {orders?.map((o) => (
        <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={`${o.number}, ${orderStatusLabel[o.status]}`} onPress={() => router.push(`/orders/${o.id}`)}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2] }}>
              <Text variant="bodyStrong" style={{ flex: 1 }}>{o.number}</Text>
              <Badge tone={orderTone(o.status)} text={orderStatusLabel[o.status]} />
            </View>
            {o.summary ? <Text color="ink2" numberOfLines={2}>{o.summary}</Text> : null}
            <Text variant="small" color="muted">
              {o.plannedDate ? `Dostawa: ${new Date(o.plannedDate).toLocaleDateString('pl-PL')}` : `Zmiana: ${new Date(o.updatedAt).toLocaleDateString('pl-PL')}`}
              {o.branchName ? ` · Oddział ${o.branchName}` : ''}
            </Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
