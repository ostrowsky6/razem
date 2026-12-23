import { useEffect, useState } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { getMemberCard } from '@/data/loyalty';
import { BackHeader, Card, Notice, Screen, Text } from '@/ui';

/** Karta wykonawcy: kod firmy do zeskanowania przy kasie w oddziale Budmat. */
export default function MemberCardScreen() {
  const [card, setCard] = useState<{ code: string; company: string } | null | undefined>(undefined);
  useEffect(() => { getMemberCard().then(setCard); }, []);

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Karta wykonawcy" fallback="/" />
      {card === undefined ? <Text color="muted">Wczytywanie…</Text> : null}
      {card === null ? <Notice tone="info">Karta jest dla firm w programie Razem więcej.</Notice> : null}
      {card ? (
        <>
          <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 28 }}>
            <Text variant="h3" style={{ textAlign: 'center' }}>{card.company}</Text>
            {/* Kod QR zawsze czarny na białym: tak skanuje go każdy czytnik, także w ciemnym motywie. */}
            <View accessible accessibilityLabel={`Kod QR karty ${card.code}`} style={{ backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12 }}>
              <QRCode value={card.code} size={220} color="#000000" backgroundColor="#FFFFFF" />
            </View>
            <Text variant="h2" style={{ letterSpacing: 2 }} selectable>{card.code}</Text>
          </Card>
          <Text color="ink2">Pokaż kod przy kasie w oddziale Budmat. Sprzedawca przypisze zakup do Twojej firmy, a punkty pojawią się w aplikacji.</Text>
          <Text variant="small" color="muted">Rozjaśnij ekran, jeśli czytnik ma problem z odczytem.</Text>
        </>
      ) : null}
    </Screen>
  );
}
