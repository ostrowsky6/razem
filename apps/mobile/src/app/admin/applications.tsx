import { space } from '@budmat/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { decideApplication, listApplications, type Application } from '@/data/admin';
import { BackHeader, Button, Card, Notice, Screen, Text, TextField } from '@/ui';

export default function AdminApplications() {
  const [list, setList] = useState<Application[] | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [reason, setReason] = useState<Record<string, string>>({});
  const load = useCallback(() => listApplications().then((r) => (r.ok ? setList(r.data) : setMsg({ tone: 'bad', text: r.error }))), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function decide(a: Application, approve: boolean) {
    if (!approve && (reason[a.id] ?? '').trim().length < 3) return setMsg({ tone: 'bad', text: 'Wpisz powód odrzucenia, zobaczy go wnioskujący.' });
    const r = await decideApplication(a.id, approve, reason[a.id]);
    setMsg(r.ok ? { tone: 'ok', text: approve ? `${a.company_name} dołączyła do programu.` : 'Wniosek odrzucony.' } : { tone: 'bad', text: r.error });
    load();
  }
  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Wnioski do programu" fallback="/admin" />
      <Text color="ink2">Sprawdź NIP w rejestrze (CEIDG lub KRS) przed zatwierdzeniem.</Text>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {!list ? <Text color="muted">Wczytywanie…</Text> : list.length === 0 ? <Notice tone="ok">Brak wniosków do rozpatrzenia.</Notice> : list.map((a) => (
        <Card key={a.id}>
          <Text variant="h3">{a.company_name}</Text>
          <Text color="ink2" style={{ fontVariant: ['tabular-nums'] }}>NIP {a.nip}</Text>
          <Text variant="small" color="muted">{a.user?.full_name ?? 'Użytkownik'} · {new Date(a.created_at).toLocaleDateString('pl-PL')}</Text>
          <TextField label="Powód odrzucenia (tylko przy odrzuceniu)" value={reason[a.id] ?? ''} onChangeText={(v) => setReason({ ...reason, [a.id]: v })} />
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <View style={{ flex: 1 }}><Button title="Zatwierdź" onPress={() => decide(a, true)} /></View>
            <View style={{ flex: 1 }}><Button title="Odrzuć" variant="danger" onPress={() => decide(a, false)} /></View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
