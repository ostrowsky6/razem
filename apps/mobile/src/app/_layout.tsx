import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigation() {
  const { name, c } = useTheme();
  const { status } = useAuth();
  const base = name === 'dark' ? DarkTheme : DefaultTheme;
  const signedIn = status === 'signedIn';
  // Ekran ładowania zostaje, dopóki nie wiemy, czy ktoś jest zalogowany (bez mignięcia logowania).
  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync().catch(() => {});
  }, [status]);
  if (status === 'loading') return null;
  return (
    <NavThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.ink, border: c.line, primary: c.accent } }}>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        {/* Zawartość aplikacji tylko po zalogowaniu (hasło albo kod z maila). */}
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="join" />
          <Stack.Screen name="community/ask" />
          <Stack.Screen name="community/[id]" />
          <Stack.Screen name="community/report" />
          <Stack.Screen name="conference" />
          <Stack.Screen name="branches" />
          <Stack.Screen name="card" />
          <Stack.Screen name="rewards" />
          <Stack.Screen name="orders/index" />
          <Stack.Screen name="orders/[id]" />
          <Stack.Screen name="complaints/index" />
          <Stack.Screen name="complaints/new" />
          <Stack.Screen name="warranty/new" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="admin" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="reset" />
          <Stack.Screen name="verify" />
        </Stack.Protected>
        {/* Regulamin i polityka prywatności muszą być dostępne przed zalogowaniem (wymóg sklepów). */}
        <Stack.Screen name="legal/index" />
        <Stack.Screen name="legal/[doc]" />
      </Stack>
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Navigation />
      </AuthProvider>
    </ThemeProvider>
  );
}
