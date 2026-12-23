import { validateSignUp, type AccountType, type SignUpErrors, type SignUpInput } from '@budmat/core';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { BackHeader, Button, Checkbox, Notice, Screen, Segmented, Text, TextField } from '@/ui';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const params = useLocalSearchParams<{ type?: string }>();
  const [f, setF] = useState<SignUpInput>({
    fullName: '', email: '', password: '', accountType: params.type === 'prywatne' ? 'prywatne' : 'firma',
    companyName: '', nip: '', acceptTerms: false, marketing: false,
  });
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const set = <K extends keyof SignUpInput>(k: K, v: SignUpInput[K]) => setF((p) => ({ ...p, [k]: v }));

  async function submit() {
    setServerError(null);
    const e = validateSignUp(f);
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const r = await signUp(f);
    setBusy(false);
    if (!r.ok) return setServerError(r.error);
    if (r.needsEmailConfirm) return setCheckEmail(true);
    router.replace('/program');
  }

  if (checkEmail) {
    return (
      <Screen edges={['top', 'bottom']}>
        <BackHeader title="Sprawdź skrzynkę" />
        <Notice tone="ok" title="Prawie gotowe">{`Wysłaliśmy link na ${f.email.trim()}. Kliknij go, żeby potwierdzić konto, a potem się zaloguj.`}</Notice>
        <Button title="Przejdź do logowania" onPress={() => router.replace('/login')} />
      </Screen>
    );
  }

  const firma = f.accountType === 'firma';
  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Załóż konto" />
      <Segmented<AccountType>
        label="Rodzaj konta"
        value={f.accountType}
        onChange={(v) => set('accountType', v)}
        options={[{ value: 'firma', label: 'Firma' }, { value: 'prywatne', label: 'Osoba prywatna' }]}
      />
      <Text variant="small" color="muted">
        {firma ? 'Firma dołącza do programu Razem więcej: punkty za zakupy i gwarancje z faktur. Wniosek zatwierdza Budmat.' : 'Konto prywatne: konferencja i informacje o programie. Do programu dołączysz później.'}
      </Text>
      <TextField label="Imię i nazwisko" value={f.fullName} onChangeText={(v) => set('fullName', v)} error={errors.fullName} autoComplete="name" textContentType="name" />
      <TextField label="E-mail" value={f.email} onChangeText={(v) => set('email', v)} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <TextField label="Hasło" value={f.password} onChangeText={(v) => set('password', v)} error={errors.password} hint="Co najmniej 8 znaków, litera i cyfra." secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      {firma ? (
        <>
          <TextField label="Nazwa firmy" value={f.companyName} onChangeText={(v) => set('companyName', v)} error={errors.companyName} autoComplete="organization" textContentType="organizationName" />
          <TextField label="NIP" value={f.nip} onChangeText={(v) => set('nip', v)} error={errors.nip} keyboardType="number-pad" hint="10 cyfr, bez kresek." maxLength={16} />
        </>
      ) : null}
      <Checkbox checked={f.acceptTerms} onChange={(v) => set('acceptTerms', v)} error={errors.acceptTerms}>
        <Text>
          Akceptuję <Link href="/legal/regulamin"><Text color="link" style={{ textDecorationLine: 'underline' }}>regulamin</Text></Link> i zapoznałem się z{' '}
          <Link href="/legal/prywatnosc"><Text color="link" style={{ textDecorationLine: 'underline' }}>polityką prywatności</Text></Link> (wymagane).
        </Text>
      </Checkbox>
      <Checkbox checked={f.marketing} onChange={(v) => set('marketing', v)}>
        <Text>Chcę dostawać informacje o nowościach i promocjach Budmat (opcjonalnie, zgodę możesz wycofać w ustawieniach).</Text>
      </Checkbox>
      {serverError ? <Notice tone="bad">{serverError}</Notice> : null}
      <Button title={firma ? 'Załóż konto i dołącz do programu' : 'Załóż konto'} onPress={submit} loading={busy} />
      <Link href="/login" style={{ paddingVertical: 12, alignSelf: 'center' }}><Text variant="bodyStrong" color="link">Mam już konto</Text></Link>
    </Screen>
  );
}
