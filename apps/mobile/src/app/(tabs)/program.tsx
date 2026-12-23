import { space } from '@budmat/theme';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { useProgram } from '@/data/useProgram';
import { AppHeader, Badge, Button, Card, ErrorState, Loading, Notice, Screen, Text } from '@/ui';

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
  const { data, error, reload } = useProgram(member);
  return (
    <Screen onRefresh={member ? () => reload() : undefined}>
      <AppHeader />
      <Text variant="label" color="accentInk">Razem więcej</Text>
      <Text variant="h1" accessibilityRole="header">Program</Text>
      {member ? (
        <>
          <Text color="ink2">{profile!.companyName}</Text>
          {error && !data ? <ErrorState message={error} onRetry={() => reload()} /> : null}
          {!data && !error ? <Loading /> : null}
          {data ? (
          <>
          <Card>
            <Text color="muted">Punkty firmy</Text>
            <Text variant="display">{pl.format(data.points)} <Text color="muted">pkt</Text></Text>
            {data.lastAward > 0 ? <Text variant="small" color="okInk">+{pl.format(data.lastAward)} pkt w ostatnich 30 dniach</Text> : null}
          </Card>
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <View style={{ flex: 1 }}><Button title="Karta wykonawcy" onPress={() => router.push('/card')} /></View>
            <View style={{ flex: 1 }}><Button title="Nagrody" variant="secondary" onPress={() => router.push('/rewards')} /></View>
          </View>
          <Text variant="h2" accessibilityRole="header">Gwarancje</Text>
          <Button title="Zgłoś gwarancję" variant="secondary" onPress={() => router.push('/warranty/new')} />
          {data.warranties.length === 0 ? <Text color="muted">Nie masz jeszcze zgłoszonych gwarancji.</Text> : null}
          {data.warranties.map((w) => (
            <Card key={w.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{w.product}</Text>
                <Text variant="small" color="muted">{w.doc} · {w.until ? `gwarancja do ${w.until}` : 'po weryfikacji'}</Text>
              </View>
              <Badge tone={w.status === 'active' ? 'ok' : w.status === 'rejected' ? 'bad' : 'warn'} text={w.status === 'active' ? 'Aktywna' : w.status === 'rejected' ? 'Odrzucona' : 'W weryfikacji'} />
            </Card>
          ))}
          </>
          ) : null}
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
