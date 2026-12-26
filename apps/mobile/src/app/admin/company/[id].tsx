import { space } from '@budmat/theme';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { addPoints, getCompany, renameCompany, type CompanyFull } from '@/data/admin';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { BackHeader, Button, Card, Loading, Notice, Screen, Segmented, Text, TextField } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');

export default function AdminCompany() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [co, setCo] = useState<CompanyFull | null>(null);
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'add' | 'sub'>('add');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(async () => {
    const r = await getCompany(id);
    if (r.ok) { setCo(r.data); setName(r.data.name); } else setMsg({ tone: 'bad', text: r.error });
  }, [id]);
  useLoadOnFocus(load);
  if (!co) return <Screen><BackHeader title="Firma" fallback="/admin/users" />{msg ? <Notice tone="bad">{msg.text}</Notice> : <Loading rows={2} />}</Screen>;

  async function savePoints() {
    const n = Number(amount.replace(/\s/g, ''));
    setBusy(true); setMsg(null);
    const r = await addPoints(co!.id, mode === 'sub' ? -n : n, reason);
    setBusy(false);
    if (!r.ok) return setMsg({ tone: 'bad', text: r.error });
    setMsg({ tone: 'ok', text: `Zapisano. Firma ma teraz ${pl.format(r.data)} pkt i dostała powiadomienie.` });
    setAmount(''); setReason(''); load();
  }
  async function saveName() {
    const r = await renameCompany(co!.id, name);
    setMsg(r.ok ? { tone: 'ok', text: 'Nazwa firmy zmieniona.' } : { tone: 'bad', text: r.error });
    load();
  }

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title={co.name} fallback="/admin/users" />
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[2] }}>
        <Text style={{ fontSize: 40, lineHeight: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{pl.format(co.points)}</Text>
        <Text color="muted">pkt · karta {co.member_code ?? '—'}{co.nip ? ` · NIP ${co.nip}` : ''}</Text>
      </View>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Card>
        <Text variant="h3" accessibilityRole="header">Punkty</Text>
        <Segmented<'add' | 'sub'> label="Dopisz lub odejmij" value={mode} onChange={setMode} options={[{ value: 'add', label: 'Dopisz' }, { value: 'sub', label: 'Odejmij' }]} />
        <TextField label="Liczba punktów" value={amount} onChangeText={setAmount} keyboardType="number-pad" placeholder="np. 250" />
        <TextField label="Powód" value={reason} onChangeText={setReason} placeholder="np. Faktura FV/12/2026/123" hint="Firma zobaczy powód w powiadomieniu i historii punktów." />
        <Button title={mode === 'add' ? 'Dopisz punkty' : 'Odejmij punkty'} onPress={savePoints} loading={busy} />
      </Card>
      <Card>
        <Text variant="h3" accessibilityRole="header">Nazwa firmy</Text>
        <TextField label="Nazwa" value={name} onChangeText={setName} />
        <Button title="Zapisz nazwę" variant="secondary" onPress={saveName} disabled={name.trim() === co.name} />
      </Card>
      <Text variant="h3" accessibilityRole="header">Historia punktów</Text>
      {co.ledger.length ? (
        <Card style={{ gap: 0, paddingVertical: space[1] }}>
          {co.ledger.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 52, paddingVertical: space[2] }}>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2}>{l.reason}</Text>
                <Text variant="small" color="muted">{new Date(l.created_at).toLocaleDateString('pl-PL')}</Text>
              </View>
              <Text variant="bodyStrong" color={l.amount > 0 ? 'okInk' : 'badInk'} style={{ fontVariant: ['tabular-nums'] }}>{l.amount > 0 ? '+' : ''}{pl.format(l.amount)}</Text>
            </View>
          ))}
        </Card>
      ) : <Notice tone="info">Brak operacji na punktach.</Notice>}
    </Screen>
  );
}
