import { validateCompanyName, validateNip } from '@budmat/core';
import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

export default function JoinProgramScreen() {
  const { applyToProgram, status } = useAuth();
  const [company, setCompany] = useState('');
  const [nip, setNip] = useState('');
  const [errors, setErrors] = useState<{ company?: string | null; nip?: string | null }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status !== 'signedIn') {
    router.replace('/register');
    return null;
  }

  async function submit() {
    const e = { company: validateCompanyName(company), nip: validateNip(nip) };
    setErrors(e);
    if (e.company || e.nip) return;
    setBusy(true);
    const r = await applyToProgram(company, nip);
    setBusy(false);
    if (!r.ok) return setServerError(r.error);
    router.replace('/program');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Dołącz do programu" fallback="/program" />
      <Text color="ink2">Podaj dane firmy. Budmat sprawdzi wniosek i włączy Twoje konto do programu Razem więcej.</Text>
      <TextField label="Nazwa firmy" value={company} onChangeText={setCompany} error={errors.company} autoComplete="organization" textContentType="organizationName" />
      <TextField label="NIP" value={nip} onChangeText={setNip} error={errors.nip} keyboardType="number-pad" hint="10 cyfr, bez kresek." maxLength={16} />
      {serverError ? <Notice tone="bad">{serverError}</Notice> : null}
      <Button title="Wyślij wniosek" onPress={submit} loading={busy} />
    </Screen>
  );
}
