import { space } from '@budmat/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';

import { listRedemptions, setRedemption, type AdminRedemption } from '@/data/admin';
import { BackHeader, Badge, Button, Card, Loading, Notice, Screen, Segmented, Text, TextField } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');
const label: Record<AdminRedemption['status'], [string, 'warn' | 'info' | 'ok' | 'bad']> = {
  pending: ['Nowa', 'warn'], approved: ['Gotowa do odbioru', 'info'], delivered: ['Wydana', 'ok'], rejected: ['Odrzucona', 'bad'],
};

export default function AdminRewards() {
  const [open, setOpen] = useState(true);
  const [list, setList] = useState<AdminRedemption[] | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(() => { setList(null); return listRedemptions(open).then((r) => (r.ok ? setList(r.data) : setMsg({ tone: 'bad', text: r.error }))); }, [open]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function go(x: AdminRedemption, status: AdminRedemption['status']) {
    const run = async () => {
      const r = await setRedemption(x.id, status, note[x.id]);
      setMsg(r.ok ? { tone: 'ok', text: status === 'approved' ? `Wysłano powiadomienie: „${x.reward_title}” gotowa do odbioru.` : status === 'delivered' ? 'Oznaczono jako wydaną.' : 'Odrzucono, punkty wróciły do firmy.' } : { tone: 'bad', text: r.error });
      load();
    };
    if (status === 'rejected') Alert.alert('Odrzucić wymianę?', `${pl.format(x.points)} pkt wróci do firmy ${x.company?.name ?? ''}.`, [{ text: 'Anuluj', style: 'cancel' }, { text: 'Odrzuć', style: 'destructive', onPress: run }]);
    else run();
  }

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Nagrody" fallback="/admin" />
      <Segmented<'open' | 'closed'> label="Widok" value={open ? 'open' : 'closed'} onChange={(v) => setOpen(v === 'open')} options={[{ value: 'open', label: 'Do realizacji' }, { value: 'closed', label: 'Zamknięte' }]} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {!list ? <Loading /> : list.length === 0 ? <Notice tone="ok">{open ? 'Brak nagród do przygotowania.' : 'Brak zamkniętych wymian.'}</Notice> : list.map((x) => (
        <Card key={x.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2], alignItems: 'center' }}>
            <Text variant="h3" style={{ flex: 1 }}>{x.reward_title}</Text>
            <Badge tone={label[x.status][1]} text={label[x.status][0]} />
          </View>
          <Text color="ink2">{x.company?.name ?? 'Firma'} · {x.user?.full_name ?? '—'}</Text>
          <Text variant="small" color="muted">{pl.format(x.points)} pkt · {new Date(x.created_at).toLocaleDateString('pl-PL')}{x.note ? ` · ${x.note}` : ''}</Text>
          {open ? (
            <>
              <TextField label="Informacja dla wykonawcy" value={note[x.id] ?? ''} onChangeText={(v) => setNote({ ...note, [x.id]: v })} placeholder="np. Odbiór w oddziale Gostynin od jutra" />
              {x.status === 'pending' ? <Button title="Gotowa do odbioru" onPress={() => go(x, 'approved')} /> : <Button title="Wydana" onPress={() => go(x, 'delivered')} />}
              <Button title="Odrzuć i zwróć punkty" variant="danger" onPress={() => go(x, 'rejected')} />
            </>
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
