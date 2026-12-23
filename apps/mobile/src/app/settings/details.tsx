import { validateAccountDetails, type AccountDetails } from '@budmat/core';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { getAccountDetails, saveAccountDetails } from '@/data/account';
import { BackHeader, Button, Card, Notice, Screen, Text, TextField } from '@/ui';

export default function AccountDetailsScreen() {
  const { profile, updateFullName } = useAuth();
  const [name, setName] = useState(profile?.fullName ?? '');
  const [d, setD] = useState<AccountDetails | null>(null);
  const [errs, setErrs] = useState<Partial<Record<keyof AccountDetails, string>>>({});
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (profile) getAccountDetails(profile.id).then(setD); }, [profile?.id]);
  useEffect(() => { if (profile) setName(profile.fullName); }, [profile?.fullName]);
  const set = (k: keyof AccountDetails) => (v: string) => setD((p) => (p ? { ...p, [k]: v } : p));

  async function save() {
    if (!profile || !d) return;
    const ve = validateAccountDetails(d);
    setErrs(ve); setMsg(null);
    if (Object.keys(ve).length) return;
    setBusy(true);
    const n = name.trim() !== profile.fullName ? await updateFullName(name) : ({ ok: true } as const);
    const r = n.ok ? await saveAccountDetails(profile.id, d) : n;
    setBusy(false);
    setMsg(r.ok ? { tone: 'ok', text: 'Zapisano dane konta.' } : { tone: 'bad', text: r.error });
  }

  return (
    <Screen>
      <BackHeader title="Dane konta" fallback="/profile" />
      <Text color="ink2">Telefon, adres i dane do faktury są opcjonalne. Widzisz je tylko Ty i administrator Budmat.</Text>
      {!d || !profile ? <ActivityIndicator /> : (
        <>
          <Card>
            <Text variant="bodyStrong" accessibilityRole="header">Dane osobowe</Text>
            <TextField label="Imię i nazwisko" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
            <TextField label="E-mail" value={profile.email} editable={false} hint="Zmianę adresu e-mail zgłoś na pomoc@budmat.com." />
            <TextField label="Telefon" value={d.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" error={errs.phone} />
          </Card>
          {profile.companyName ? (
            <Card>
              <Text variant="bodyStrong" accessibilityRole="header">Firma w programie</Text>
              <TextField label="Nazwa firmy" value={profile.companyName} editable={false} hint="Nazwę firmy zweryfikowaną po NIP zmienia administrator Budmat (Panel Budmat → Konta)." />
            </Card>
          ) : null}
          <Card>
            <Text variant="bodyStrong" accessibilityRole="header">Adres</Text>
            <TextField label="Ulica i numer" value={d.street} onChangeText={set('street')} autoComplete="street-address" textContentType="fullStreetAddress" error={errs.street} />
            <TextField label="Kod pocztowy" value={d.postalCode} onChangeText={set('postalCode')} placeholder="00-000" keyboardType="numbers-and-punctuation" autoComplete="postal-code" textContentType="postalCode" error={errs.postalCode} />
            <TextField label="Miejscowość" value={d.city} onChangeText={set('city')} textContentType="addressCity" error={errs.city} />
          </Card>
          <Card>
            <Text variant="bodyStrong" accessibilityRole="header">Dane do faktury</Text>
            <TextField label="Nazwa firmy lub imię i nazwisko" value={d.invoiceName} onChangeText={set('invoiceName')} textContentType="organizationName" error={errs.invoiceName} />
            <TextField label="NIP (opcjonalnie)" value={d.nip} onChangeText={set('nip')} keyboardType="number-pad" error={errs.nip} />
          </Card>
          {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
          <Button title="Zapisz zmiany" onPress={save} loading={busy} />
        </>
      )}
    </Screen>
  );
}
