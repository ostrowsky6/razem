import { space } from '@budmat/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { listOrders, orderStatusLabel, orderSteps, type Order } from '@/data/loyalty';
import { BackHeader, Badge, Button, Card, Screen, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const [o, setO] = useState<Order | null>(null);
  useEffect(() => { listOrders().then((r) => r.ok && setO(r.data.find((x) => x.id === id) ?? null)); }, [id]);

  if (!o) return <Screen edges={['top', 'bottom']}><BackHeader title="Zamówienie" fallback="/orders" /><Text color="muted">Wczytywanie…</Text></Screen>;
  const stepIndex = Math.max(orderSteps.indexOf(o.status === 'ready' ? 'shipping' : o.status), 0);

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title={o.number} fallback="/orders" />
      <Card>
        <View style={{ flexDirection: 'row' }}><Badge tone={o.status === 'delivered' ? 'ok' : o.status === 'cancelled' ? 'bad' : 'accent'} text={orderStatusLabel[o.status]} /></View>
        {o.summary ? <Text variant="bodyStrong">{o.summary}</Text> : null}
        {o.deliveryAddress ? <Text color="ink2">{o.deliveryAddress}</Text> : null}
        {o.plannedDate ? <Text color="ink2">Planowana dostawa: {new Date(o.plannedDate).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</Text> : null}
        {o.status !== 'cancelled' ? (
          <View accessibilityLabel={`Etap ${stepIndex + 1} z ${orderSteps.length}`} style={{ flexDirection: 'row', gap: 6, marginTop: space[2] }}>
            {orderSteps.map((s, i) => (
              <View key={s} style={{ flex: 1, gap: 4 }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: i <= stepIndex ? c.accent : c.line2 }} />
                <Text variant="small" color={i <= stepIndex ? 'ink' : 'muted'} style={{ fontSize: 11 }}>{orderStatusLabel[s]}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Card>
      <Text variant="h2" accessibilityRole="header">Historia</Text>
      <Card>
        {[...o.events].reverse().map((e, i) => (
          <View key={e.at + e.status} style={{ paddingVertical: space[2], borderTopWidth: i ? 1 : 0, borderTopColor: c.line, gap: 2 }}>
            <Text variant="bodyStrong">{orderStatusLabel[e.status]}</Text>
            <Text variant="small" color="muted">{new Date(e.at).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</Text>
            {e.note ? <Text color="ink2">{e.note}</Text> : null}
          </View>
        ))}
      </Card>
      <Button title="Zgłoś reklamację do zamówienia" variant="secondary" onPress={() => router.push({ pathname: '/complaints/new', params: { orderId: o.id, number: o.number } })} />
    </Screen>
  );
}
