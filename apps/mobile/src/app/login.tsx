import { space } from '@budmat/theme';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { BackHeader, Button, Logo, Screen, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function LoginScreen() {
  const { c } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const input = { minHeight: 52, borderWidth: 1, borderColor: c.line3, borderRadius: 10, paddingHorizontal: 14, fontSize: 16, color: c.ink, backgroundColor: c.surface } as const;

  async function signIn() {
    setError(null);
    if (!email.includes('@') || password.length < 8) {
      setError('Podaj poprawny e-mail i hasło (co najmniej 8 znaków).');
      return;
    }
    if (!supabase) {
      Alert.alert('Tryb demonstracyjny', 'Logowanie zadziała po podłączeniu projektu Supabase (klucze w pliku .env).');
      return;
    }
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (e) setError('Nie udało się zalogować. Sprawdź e-mail i hasło.');
    else router.back();
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Logo />
      <BackHeader title="Zaloguj się" />
      {!isSupabaseConfigured ? <Text variant="small" color="warnInk">Tryb demonstracyjny: brak połączenia z bazą.</Text> : null}
      <View style={{ gap: space[2] }}>
        <Text variant="small" color="ink2">E-mail</Text>
        <TextInput style={input} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="np. jan@firma.pl" placeholderTextColor={c.muted2} accessibilityLabel="E-mail" />
        <Text variant="small" color="ink2">Hasło</Text>
        <TextInput style={input} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" placeholder="Wpisz hasło" placeholderTextColor={c.muted2} accessibilityLabel="Hasło" />
      </View>
      {error ? <Text variant="small" color="badInk" accessibilityLiveRegion="polite">{error}</Text> : null}
      <Button title="Zaloguj się" onPress={signIn} loading={busy} />
    </Screen>
  );
}
