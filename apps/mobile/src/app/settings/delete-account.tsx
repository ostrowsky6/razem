import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Card, Checkbox, Notice, Screen, Text } from '@/ui';

/** Usuwanie konta w aplikacji: wymóg App Store (5.1.1(v)) i Google Play. */
export default function DeleteAccountScreen() {
  const { deleteAccount, profile } = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function ask() {
    if (!confirm) return setError('Zaznacz, że rozumiesz skutki usunięcia konta.');
    Alert.alert('Usunąć konto?', 'Tej operacji nie można cofnąć.', [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń konto', style: 'destructive', onPress: run },
    ]);
  }

  async function run() {
    setBusy(true);
    const r = await deleteAccount();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.dismissAll();
    router.replace('/');
    Alert.alert('Konto usunięte', 'Twoje konto i dane zostały usunięte.');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Usuń konto" fallback="/settings" />
      <Card>
        <Text variant="bodyStrong">Co zostanie usunięte</Text>
        <Text color="ink2">• Twoje konto {profile?.email ? `(${profile.email})` : ''} i dane logowania</Text>
        <Text color="ink2">• Dane profilu, zgody i ustawienia powiadomień</Text>
        <Text color="ink2">• Wnioski o dołączenie do programu</Text>
        <Text variant="small" color="muted">Punkty i gwarancje należą do firmy i zostają na jej koncie. Dokumenty sprzedaży przechowujemy tak długo, jak wymagają przepisy.</Text>
      </Card>
      <Checkbox checked={confirm} onChange={(v) => { setConfirm(v); setError(null); }}>
        <Text>Rozumiem, że usunięcia konta nie można cofnąć.</Text>
      </Checkbox>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button title="Usuń konto na zawsze" variant="danger" onPress={ask} loading={busy} />
    </Screen>
  );
}
