import { space } from '@budmat/theme';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { demoProgram } from '@/data/demo';
import { Badge, Button, Card, Notice, Screen, Text } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');

const perks = [
  { title: 'Punkty za zakupy', body: 'Każda faktura z Budmat to punkty dla Twojej firmy.' },
  { title: 'Gwarancje z faktur', body: 'Gwarancję rejestrujesz na podstawie dokumentu sprzedaży.' },
  { title: 'Konta dla pracowników', body: 'Pracownicy zgłaszają zakupy na wspólne konto firmy.' },
];

function JoinCard() {
  const { status, application } = useAuth();
  if (application?.status === 'pending') {
    return (
      <Notice tone="warn" title="Wniosek w weryfikacji">
        {`${application.companyName}, NIP ${application.nip}. Damy znać, gdy Budmat zatwierdzi Twoją firmę.`}
      </Notice>
    );
  }
  const signedIn = status === 'signedIn';
  return (
    <Card style={{ gap: space[3] }}>
      <Text variant="h3">Dołącz do programu Razem więcej</Text>
      <Text color="ink2">Zbieraj punkty za zakupy w Budmat, rejestruj gwarancje z faktur i dodawaj pracowników firmy.</Text>
      {application?.status === 'rejected' ? <Notice tone="bad">Poprzedni wniosek został odrzucony. Możesz złożyć nowy.</Notice> : null}
      <Button title="Dołącz do programu" onPress={() => router.push(signedIn ? '/join' : '/register?type=firma')} accessibilityHint={signedIn ? 'Otwiera formularz danych firmy' : 'Otwiera rejestrację konta firmy'} />
      {!signedIn ? <Button title="Mam już konto" variant="secondary" onPress={() => router.push('/login')} /> : null}
    </Card>
  );
}

export default function ProgramScreen() {
  const { profile } = useAuth();
  const member = !!profile?.companyName;
  return (
    <Screen>
      <Text variant="label" color="accentInk">Razem więcej</Text>
      <Text variant="h1" accessibilityRole="header">Program</Text>
      {member ? (
        <>
          <Text color="ink2">{profile!.companyName}</Text>
          <Card>
            <Text color="muted">Punkty firmy</Text>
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
        </>
      ) : (
        <>
          <JoinCard />
          {perks.map((p) => (
            <Card key={p.title}>
              <Text variant="bodyStrong">{p.title}</Text>
              <Text color="ink2">{p.body}</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
