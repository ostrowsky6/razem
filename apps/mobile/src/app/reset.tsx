import { validateEmail, validatePassword } from '@budmat/core';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

/** Reset hasła: e-mail → kod z maila + nowe hasło, wszystko w aplikacji. */
export default function ResetScreen() {
  const { resetPassword, resetWithCode, status } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pass, setPass] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; code?: string | null; pass?: string | null }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
  const [busy, setBusy] = useState(false);

  async function send() {
    const e = validateEmail(email);
    setErrors({ email: e });
    if (e) return;
    setBusy(true);
    const r = await resetPassword(email);
    setBusy(false);
    if (!r.ok) return setServerError(r.error);
    setServerError(null);
    setStep('code');
  }

  async function save() {
    const e = { code: /^\d{6,10}$/.test(code) ? null : 'Wpisz kod z maila (same cyfry).', pass: validatePassword(pass) };
    setErrors(e);
    if (e.code || e.pass) return;
    setBusy(true);
    const r = await resetWithCode(email, code, pass);
    setBusy(false);
    if (!r.ok) return setServerError(r.error);
    setStep('done');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title={status === 'signedIn' ? 'Zmień hasło' : 'Resetuj hasło'} />
      {step === 'email' ? (
        <>
          <Text color="ink2">Podaj e-mail przypisany do konta. Wyślemy kod do ustawienia nowego hasła.</Text>
          <TextField label="E-mail" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" onSubmitEditing={send} />
          {serverError ? <Notice tone="bad">{serverError}</Notice> : null}
          <Button title="Wyślij kod" onPress={send} loading={busy} />
        </>
      ) : step === 'code' ? (
        <>
          <Notice tone="ok" title="Sprawdź skrzynkę">{`Jeśli konto ${email.trim()} istnieje, wysłaliśmy kod. Sprawdź też folder spam.`}</Notice>
          <TextField label="Kod z maila" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} error={errors.code} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={10} />
          <TextField label="Nowe hasło" value={pass} onChangeText={setPass} error={errors.pass} hint="Co najmniej 8 znaków, litera i cyfra." secureTextEntry autoComplete="new-password" textContentType="newPassword" />
          {serverError ? <Notice tone="bad">{serverError}</Notice> : null}
          <Button title="Zapisz nowe hasło" onPress={save} loading={busy} />
          <Button title="Wyślij kod ponownie" variant="secondary" onPress={send} />
        </>
      ) : (
        <>
          <Notice tone="ok" title="Hasło zmienione">Jesteś zalogowany nowym hasłem.</Notice>
          <Button title="Przejdź do programu" onPress={() => router.replace('/program')} />
        </>
      )}
    </Screen>
  );
}
