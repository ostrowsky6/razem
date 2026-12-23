import { space } from '@budmat/theme';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { BranchMap } from '@/components/BranchMap';
import { distanceKm, listBranches, type Branch } from '@/data/loyalty';
import { BackHeader, Badge, Button, Card, Notice, Screen, Text } from '@/ui';

function navigateUrl(b: Branch) {
  const q = b.lat != null && b.lng != null ? `${b.lat},${b.lng}` : encodeURIComponent(b.address);
  return Platform.OS === 'ios' ? `http://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

export default function BranchesScreen() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => { listBranches().then(setBranches); }, []);

  async function locate() {
    setInfo(null);
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return setInfo('Bez dostępu do lokalizacji pokazujemy wszystkie oddziały. Możesz go włączyć w ustawieniach telefonu.');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  }

  const sorted = useMemo(() => {
    const withDist = branches.map((b) => ({ ...b, km: me && b.lat != null && b.lng != null ? distanceKm(me, { lat: b.lat, lng: b.lng }) : null }));
    return me ? withDist.sort((a, z) => (a.km ?? 9999) - (z.km ?? 9999)) : withDist;
  }, [branches, me]);

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Oddziały Budmat" fallback="/" />
      <BranchMap branches={branches} selected={selected} onSelect={setSelected} />
      {!me ? <Button title="Pokaż najbliższy oddział" variant="secondary" onPress={locate} /> : null}
      {info ? <Notice tone="info">{info}</Notice> : null}
      {sorted.map((b, i) => (
        <Card key={b.id} style={selected === b.id ? { borderWidth: 2 } : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' }}>
            <Text variant="h3" accessibilityRole="header" style={{ flex: 1 }}>{b.city}</Text>
            {me && i === 0 && b.km != null ? <Badge tone="ok" text="Najbliżej" /> : null}
            {b.km != null ? <Text variant="small" color="muted">{b.km < 10 ? b.km.toFixed(1) : Math.round(b.km)} km</Text> : null}
          </View>
          <Text color="ink2">{b.name}</Text>
          <Text>{b.address}</Text>
          <Text variant="small" color="muted">{b.hours ?? 'Godziny otwarcia: zadzwoń do oddziału'}</Text>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <View style={{ flex: 1 }}><Button title="Nawiguj" onPress={() => Linking.openURL(navigateUrl(b))} accessibilityHint={`Otwiera nawigację do ${b.city}`} /></View>
            {b.phone ? <View style={{ flex: 1 }}><Button title="Zadzwoń" variant="secondary" onPress={() => Linking.openURL(`tel:${b.phone!.replace(/\s/g, '')}`)} accessibilityHint={b.phone} /></View> : null}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
