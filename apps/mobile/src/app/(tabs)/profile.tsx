import { roleLabel } from '@budmat/theme';
import { router } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { AppHeader, Badge, Button, Card, ListRow, Screen, Text } from '@/ui';

export default function ProfileScreen() {
  const { status, profile, signOut } = useAuth();

  if (status !== 'signedIn' || !profile) {
    return (
      <Screen>
        <AppHeader />
        <Text variant="h1" accessibilityRole="header">Profil</Text>
        <Card>
          <Text variant="h3">Nie jesteś zalogowany</Text>
          <Text color="ink2">Zaloguj się albo załóż konto, żeby dołączyć do programu i zapisać się na konferencję.</Text>
          <Button title="Zaloguj się" onPress={() => router.push('/login')} />
          <Button title="Załóż konto" variant="secondary" onPress={() => router.push('/register')} />
        </Card>
        <Card style={{ paddingVertical: 0 }}>
          <ListRow title="Ustawienia" subtitle="Wygląd aplikacji" href="/settings" />
          <ListRow title="Regulamin i prywatność" href="/legal" />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader />
      <Text variant="h1" accessibilityRole="header">{profile.fullName}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Badge tone="bad" text={roleLabel[profile.role]} />
        <Text color="ink2">{profile.companyName ?? profile.email}</Text>
      </View>
      <Card style={{ paddingVertical: 0 }}>
        <ListRow title="Program Razem więcej" href="/program" />
        <ListRow title="Moje pytania" subtitle="Społeczność" href={{ pathname: '/community', params: { filter: 'moje' } }} />
        {profile.role === 'admin' ? <ListRow title="Panel Budmat" subtitle="Konta, punkty, gwarancje, nagrody, moderacja" href="/admin" /> : null}
        <ListRow title="Dane konta" subtitle="Imię, telefon, adres, NIP" href="/settings/details" />
        <ListRow title="Ustawienia konta" subtitle="Wygląd, zgody, usuwanie konta" href="/settings" />
        <ListRow title="Regulamin i prywatność" href="/legal" />
      </Card>
      <Button title="Wyloguj się" variant="danger" onPress={signOut} />
    </Screen>
  );
}
