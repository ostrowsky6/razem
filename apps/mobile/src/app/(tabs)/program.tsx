import { space } from '@budmat/theme';
import { router } from 'expo-router';
import { View } from 'react-native';

import { demoProgram } from '@/data/demo';
import { Badge, Button, Card, Screen, Text } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');

export default function ProgramScreen() {
  return (
    <Screen>
      <Text variant="label" color="accentInk">Razem więcej</Text>
      <Text variant="h1" accessibilityRole="header">Program</Text>
      <Text color="ink2">{demoProgram.company}</Text>
      <Card style={{ gap: space[3] }}>
        <Text variant="h3">Dołącz do programu Razem więcej</Text>
        <Text color="ink2">Zbieraj punkty za zakupy w Budmat, rejestruj gwarancje z faktur i dodawaj pracowników firmy.</Text>
        <Button title="Dołącz do programu" onPress={() => router.push('/login')} accessibilityHint="Otwiera logowanie i rejestrację" />
      </Card>
      <Card>
        <Text color="muted">Twoje punkty</Text>
        <Text variant="display">{pl.format(demoProgram.points)} <Text color="muted">pkt</Text></Text>
        <Text variant="small" color="okInk">+{demoProgram.lastAward} pkt w tym miesiącu</Text>
      </Card>
      <Text variant="h2" accessibilityRole="header">Gwarancje</Text>
      {demoProgram.warranties.map((w) => (
        <Card key={w.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{w.product}</Text>
            <Text variant="small" color="muted">{w.doc} · {w.until ? `gwarancja do ${w.until}` : 'po weryfikacji'}</Text>
          </View>
          <Badge tone={w.status === 'active' ? 'ok' : 'warn'} text={w.status === 'active' ? 'Aktywna' : 'W weryfikacji'} />
        </Card>
      ))}
      <Button title="Zarejestruj gwarancję" onPress={() => {}} />
    </Screen>
  );
}
