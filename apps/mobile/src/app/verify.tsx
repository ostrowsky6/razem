import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

/** Potwierdzenie konta 6-cyfrowym kodem z maila (działa bez strony internetowej). */
export default function VerifyScreen() {
  const { email = '', resend } = useLocalSearchParams<{ email?: string; resend?: string }>();
  const { verifySignupCode, resendSignupCode, signIn } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (resend === '1' && email) resendSignupCode(email).then((r) => setInfo(r.ok ? 'Wysłaliśmy nowy kod.' : r.error));
  }, [resend, email, resendSignupCode]);

  async function submit() {
    if (!/^\d{6,10}$/.test(code.trim())) return setError('Wpisz kod z maila (same cyfry).');
    setError(null);
    setBusy(true);
    const r = await verifySignupCode(email, code);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.replace('/program');
  }

  async function again() {
    setError(null);
    const r = await resendSignupCode(email);
    setInfo(r.ok ? 'Wysłaliśmy nowy kod. Sprawdź też folder spam.' : r.error);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Potwierdź e-mail" fallback="/login" />
      <Text color="ink2">Wysłaliśmy wiadomość na {email}. Wpisz kod z maila albo kliknij w mailu link potwierdzający i wróć tu, żeby się zalogować.</Text>
      <Button title="Kliknąłem link, zaloguj mnie" variant="secondary" onPress={() => router.replace('/login')} />
      <TextField
        label="Kod z maila"
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
        error={error}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={10}
        onSubmitEditing={submit}
      />
      {info ? <Notice tone="ok">{info}</Notice> : null}
      <Button title="Potwierdź konto" onPress={submit} loading={busy} />
      <Button title="Wyślij kod ponownie" variant="secondary" onPress={again} />
    </Screen>
  );
}
