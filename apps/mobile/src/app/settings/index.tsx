import type { ThemePreference } from '@budmat/theme';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Card, ListRow, Screen, Segmented, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function SettingsScreen() {
  const { preference, setPreference } = useTheme();
  const { status } = useAuth();
  return (
    <Screen>
      <BackHeader title="Ustawienia" fallback="/profile" />
      <Card>
        <Text variant="bodyStrong">Wygląd aplikacji</Text>
        <Segmented<ThemePreference>
          label="Motyw"
          value={preference}
          onChange={setPreference}
          options={[{ value: 'light', label: 'Jasny' }, { value: 'dark', label: 'Ciemny' }, { value: 'system', label: 'Systemowy' }]}
        />
        <Text variant="small" color="muted">Systemowy dopasowuje się do ustawień telefonu.</Text>
      </Card>
      <Card style={{ paddingVertical: 0 }}>
        <ListRow title="Regulamin i prywatność" href="/legal" />
        {status === 'signedIn' ? <ListRow title="Zmień hasło" subtitle="Wyślemy link na Twój e-mail" href="/reset" /> : null}
        {status === 'signedIn' ? <ListRow title="Usuń konto" danger href="/settings/delete-account" /> : null}
      </Card>
    </Screen>
  );
}
