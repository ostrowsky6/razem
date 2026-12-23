import { company } from '@budmat/core';
import { useState } from 'react';
import { Linking, Switch, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Card, ListRow, Notice, Screen, Segmented, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function SettingsScreen() {
  const { preference, setPreference, c, name } = useTheme();
  const { status, marketing, setMarketing } = useAuth();
  const [err, setErr] = useState<string | null>(null);
  return (
    <Screen>
      <BackHeader title="Ustawienia" fallback="/profile" />
      <Card>
        <Text variant="bodyStrong" accessibilityRole="header">Wygląd aplikacji</Text>
        <Segmented<'light' | 'dark'>
          label="Motyw"
          value={name}
          onChange={setPreference}
          options={[{ value: 'light', label: 'Jasny' }, { value: 'dark', label: 'Ciemny' }]}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
          <View style={{ flex: 1 }}>
            <Text>Systemowy</Text>
            <Text variant="small" color="muted">Jasny lub ciemny tak jak w telefonie</Text>
          </View>
          <Switch
            accessibilityLabel="Motyw systemowy"
            value={preference === 'system'}
            onValueChange={(v) => setPreference(v ? 'system' : name)}
            trackColor={{ true: c.accent, false: c.line3 }}
          />
        </View>
      </Card>
      {status === 'signedIn' ? (
        <Card>
          <Text variant="bodyStrong">Zgody</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
            <Text style={{ flex: 1 }}>Informacje o nowościach i promocjach Budmat</Text>
            <Switch
              accessibilityLabel="Informacje o nowościach i promocjach Budmat"
              value={marketing}
              onValueChange={async (v) => { setErr(null); const r = await setMarketing(v); if (!r.ok) setErr(r.error); }}
              trackColor={{ true: c.accent, false: c.line3 }}
            />
          </View>
          {err ? <Notice tone="bad">{err}</Notice> : null}
        </Card>
      ) : null}
      <Card style={{ paddingVertical: 0 }}>
        <ListRow title="Regulamin i prywatność" href="/legal" />
        <ListRow title="Pomoc i kontakt" subtitle={company.supportEmail} onPress={() => Linking.openURL(`mailto:${company.supportEmail}`)} />
        {status === 'signedIn' ? <ListRow title="Zmień hasło" subtitle="Wyślemy kod lub link na Twój e-mail" href="/reset" /> : null}
        {status === 'signedIn' ? <ListRow title="Usuń konto" danger href="/settings/delete-account" /> : null}
      </Card>
    </Screen>
  );
}
