import { validateEmail } from '@budmat/core';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

export default function ResetScreen() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const e = validateEmail(email);
    setError(e);
    if (e) return;
    setBusy(true);
    const r = await resetPassword(email);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setSent(true);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Resetuj hasło" />
      {sent ? (
        <>
          <Notice tone="ok" title="Sprawdź skrzynkę">Jeśli konto z tym adresem istnieje, wysłaliśmy link do ustawienia nowego hasła.</Notice>
          <Button title="Wróć do logowania" onPress={() => router.replace('/login')} />
        </>
      ) : (
        <>
          <Text color="ink2">Podaj e-mail przypisany do konta. Wyślemy link do ustawienia nowego hasła.</Text>
          <TextField label="E-mail" value={email} onChangeText={setEmail} error={error} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" onSubmitEditing={submit} />
          <Button title="Wyślij link" onPress={submit} loading={busy} />
        </>
      )}
    </Screen>
  );
}
