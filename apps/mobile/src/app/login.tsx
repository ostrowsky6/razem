import { validateEmail } from '@budmat/core';
import { space } from '@budmat/theme';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Logo, Notice, Screen, Text, TextField } from '@/ui';

export default function LoginScreen() {
  const { signIn, demo } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const e = validateEmail(email);
    setEmailError(e);
    if (e) return;
    if (!password) return setError('Podaj hasło.');
    setBusy(true);
    const r = await signIn(email, password);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Logo />
      <BackHeader title="Zaloguj się" />
      {demo ? <Notice tone="warn" title="Tryb demonstracyjny">Baza nie jest jeszcze podłączona. Możesz się zalogować dowolnym adresem e-mail i hasłem.</Notice> : null}
      <TextField label="E-mail" value={email} onChangeText={setEmail} error={emailError} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="np. jan@firma.pl" returnKeyType="next" />
      <TextField label="Hasło" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Wpisz hasło" returnKeyType="go" onSubmitEditing={submit} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {error?.includes('potwierdź') ? (
        <Button title="Wpisz kod z maila" variant="secondary" onPress={() => router.push({ pathname: '/verify', params: { email: email.trim(), resend: '1' } })} />
      ) : null}
      <Button title="Zaloguj się" onPress={submit} loading={busy} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3], flexWrap: 'wrap' }}>
        <Link href="/reset" style={{ paddingVertical: 12 }}><Text variant="bodyStrong" color="link">Nie pamiętasz hasła?</Text></Link>
        <Link href="/register" style={{ paddingVertical: 12 }}><Text variant="bodyStrong" color="link">Załóż konto</Text></Link>
      </View>
    </Screen>
  );
}
