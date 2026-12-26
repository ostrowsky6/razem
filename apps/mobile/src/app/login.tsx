import { validateEmail } from '@budmat/core';
import { space } from '@budmat/theme';
import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { Button, Card, Logo, Notice, Screen, Segmented, Text, TextField } from '@/ui';

type Mode = 'code' | 'password';

/** Ekran wejściowy: bez logowania nie widać zawartości aplikacji. Kod z maila albo hasło. */
export default function LoginScreen() {
  const { signIn, sendLoginCode, verifyLoginCode, signInDemo, demo } = useAuth();
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  function checkEmail() {
    const e = validateEmail(email);
    setEmailError(e);
    return !e;
  }
  async function sendCode() {
    setError(null);
    if (!checkEmail()) return;
    setBusy(true);
    const r = await sendLoginCode(email);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setSentTo(email.trim());
  }
  async function confirmCode() {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) return setError('Wpisz 6 cyfr z maila.');
    setBusy(true);
    const r = await verifyLoginCode(sentTo ?? email, code);
    setBusy(false);
    if (!r.ok) setError(r.error);
  }
  async function withPassword() {
    setError(null);
    if (!checkEmail()) return;
    if (!password) return setError('Podaj hasło.');
    setBusy(true);
    const r = await signIn(email, password);
    setBusy(false);
    if (!r.ok) setError(r.error.startsWith('Nieprawidłowy') ? `${r.error} Wysłany adres: ${email.trim().toLowerCase()}` : r.error);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ paddingTop: space[6], gap: space[5] }}>
        <Logo />
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 34, lineHeight: 40, fontWeight: '300' }}>Razem</Text>
          <Text style={{ fontSize: 34, lineHeight: 40, fontWeight: '900' }} accessibilityRole="header">więcej.</Text>
          <Text color="ink2" style={{ marginTop: space[2] }}>Program Budmat dla wykonawców, dystrybutorów i inwestorów. Zaloguj się, żeby zobaczyć punkty, zamówienia i społeczność.</Text>
        </View>
      </View>
      {demo ? (
        <Card>
          <Text variant="bodyStrong">Wersja demonstracyjna</Text>
          <Text color="ink2">Dane są przykładowe. Wybierz, kim chcesz wejść:</Text>
          <Button title="Wykonawca (Dach-Pol)" onPress={() => signInDemo('wykonawca')} />
          <Button title="Inwestor" variant="secondary" onPress={() => signInDemo('klient')} />
          <Button title="Administrator Budmat" variant="secondary" onPress={() => signInDemo('admin')} />
          <Text variant="small" color="muted">Możesz też wpisać dowolny e-mail i hasło poniżej.</Text>
        </Card>
      ) : null}
      <Segmented<Mode> label="Sposób logowania" value={mode} onChange={(m) => { setMode(m); setError(null); }}
        options={[{ value: 'password', label: 'Hasło' }, { value: 'code', label: 'Kod z maila' }]} />
      <TextField label="E-mail" value={email} onChangeText={(v) => { setEmail(v); if (sentTo) setSentTo(null); }} error={emailError} autoCapitalize="none" autoComplete="email"
        keyboardType="email-address" textContentType="emailAddress" placeholder="np. jan@firma.pl" returnKeyType={mode === 'code' ? 'send' : 'next'} onSubmitEditing={mode === 'code' ? sendCode : undefined} />
      {mode === 'password' ? (
        <>
          <TextField label="Hasło" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Wpisz hasło" returnKeyType="go" onSubmitEditing={withPassword} />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button title="Zaloguj się" onPress={withPassword} loading={busy} />
          <Link href="/reset" style={{ paddingVertical: 12 }}><Text variant="bodyStrong" color="link">Nie pamiętasz hasła?</Text></Link>
        </>
      ) : sentTo ? (
        <>
          <Notice tone="info">Wysłaliśmy 6-cyfrowy kod na {sentTo}. Kod jest ważny przez godzinę.</Notice>
          <TextField label="Kod z maila" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code"
            textContentType="oneTimeCode" placeholder="000000" maxLength={6} returnKeyType="go" onSubmitEditing={confirmCode}
            style={{ fontSize: 26, letterSpacing: 10, fontVariant: ['tabular-nums'], textAlign: 'center' }} />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button title="Zaloguj się" onPress={confirmCode} loading={busy} />
          <Button title="Wyślij kod ponownie" variant="secondary" onPress={sendCode} disabled={busy} />
        </>
      ) : (
        <>
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button title="Wyślij kod" onPress={sendCode} loading={busy} />
        </>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space[3], marginTop: space[2] }}>
        <Link href="/register" style={{ paddingVertical: 12 }}><Text variant="bodyStrong" color="link">Załóż konto</Text></Link>
        <Link href="/legal" style={{ paddingVertical: 12 }}><Text color="muted">Regulamin i prywatność</Text></Link>
      </View>
    </Screen>
  );
}
