import { Card, ListRow, Screen, Text } from '@/ui';

export default function ProfileScreen() {
  return (
    <Screen>
      <Text variant="h1" accessibilityRole="header">Profil</Text>
      <Card style={{ paddingVertical: 0 }}>
        <ListRow title="Zaloguj się" subtitle="Albo załóż konto i dołącz do programu" href="/login" />
        <ListRow title="Dane osobowe i firmy" />
        <ListRow title="Ustawienia konta" subtitle="Wygląd, prywatność, usuwanie konta" href="/settings" />
        <ListRow title="Regulamin i prywatność" />
      </Card>
    </Screen>
  );
}
