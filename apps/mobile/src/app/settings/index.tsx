import type { ThemePreference } from '@budmat/theme';

import { BackHeader, Card, ListRow, Screen, Segmented, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function SettingsScreen() {
  const { preference, setPreference } = useTheme();
  return (
    <Screen>
      <BackHeader title="Ustawienia konta" />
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
        <ListRow title="Prywatność i zgody" />
        <ListRow title="Zmień hasło" />
        <ListRow title="Usuń konto" danger />
      </Card>
    </Screen>
  );
}
