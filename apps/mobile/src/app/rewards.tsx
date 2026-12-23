import { space } from '@budmat/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { listRewards, redeemReward, type Redemption, type Reward } from '@/data/loyalty';
import { BackHeader, Badge, Button, Card, Notice, Screen, Text } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');
const statusText: Record<Redemption['status'], [string, 'warn' | 'info' | 'ok' | 'bad']> = {
  pending: ['Czeka na realizację', 'warn'], approved: ['Gotowa do odbioru', 'ok'], delivered: ['Wydana', 'ok'], rejected: ['Odrzucona, punkty wróciły', 'bad'],
};

export default function RewardsScreen() {
  const [data, setData] = useState<{ rewards: Reward[]; redemptions: Redemption[]; points: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await listRewards();
    if (r.ok) setData(r.data); else setError(r.error);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function ask(w: Reward) {
    Alert.alert(w.title, `Wymienić ${pl.format(w.pointsCost)} pkt na tę nagrodę? Budmat skontaktuje się w sprawie odbioru.`, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Wymień', onPress: async () => {
        const r = await redeemReward(w);
        if (!r.ok) return setError(r.error);
        setError(null);
        setOk(`Zamówiono: ${w.title}. Odbiór potwierdzimy w aplikacji.`);
        load();
      } },
    ]);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Nagrody" fallback="/" />
      {data ? <Text variant="display">{pl.format(data.points)} <Text color="muted">pkt do wykorzystania</Text></Text> : <Text color="muted">Wczytywanie…</Text>}
      {ok ? <Notice tone="ok">{ok}</Notice> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {data?.rewards.length === 0 ? <Notice tone="info">Katalog nagród pojawi się wkrótce.</Notice> : null}
      {data?.rewards.map((w) => {
        const enough = data.points >= w.pointsCost;
        return (
          <Card key={w.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2] }}>
              <Text variant="h3" style={{ flex: 1 }}>{w.title}</Text>
              <Badge tone="accent" text={`${pl.format(w.pointsCost)} pkt`} />
            </View>
            {w.description ? <Text color="ink2">{w.description}</Text> : null}
            <Button title={enough ? 'Wymień punkty' : `Brakuje ${pl.format(w.pointsCost - data.points)} pkt`} disabled={!enough} variant={enough ? 'primary' : 'secondary'} onPress={() => ask(w)} />
          </Card>
        );
      })}
      {data?.redemptions.length ? <Text variant="h2" accessibilityRole="header">Twoje wymiany</Text> : null}
      {data?.redemptions.map((x) => (
        <Card key={x.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{x.rewardTitle}</Text>
            <Text variant="small" color="muted">{pl.format(x.points)} pkt · {new Date(x.createdAt).toLocaleDateString('pl-PL')}{x.note ? ` · ${x.note}` : ''}</Text>
          </View>
          <Badge tone={statusText[x.status][1]} text={statusText[x.status][0]} />
        </Card>
      ))}
    </Screen>
  );
}
