import { Stack } from 'expo-router';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Notice, Screen } from '@/ui';

/** Panel Budmat: tylko rola admin. To osłona interfejsu; dostęp do danych i tak sprawdza baza. */
export default function AdminLayout() {
  const { profile, status } = useAuth();
  if (status === 'loading') return null;
  if (profile?.role !== 'admin') return (
    <Screen><BackHeader title="Panel Budmat" fallback="/" /><Notice tone="bad" title="Brak dostępu">Ta część aplikacji jest tylko dla administratorów Budmat.</Notice></Screen>
  );
  return <Stack screenOptions={{ headerShown: false }} />;
}
