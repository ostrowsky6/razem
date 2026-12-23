import { space } from '@budmat/theme';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { PhotoViewer } from '@/components/PhotoViewer';
import { complaintFileUrls, listComplaints, updateComplaint, type AdminComplaint, type ComplaintStatus } from '@/data/admin';
import { BackHeader, Badge, Button, Card, Loading, Notice, Screen, Segmented, Text, TextField } from '@/ui';

const label: Record<ComplaintStatus, string> = { new: 'Przyjęta', in_review: 'Rozpatrywana', accepted: 'Uznana', rejected: 'Nieuznana', resolved: 'Zakończona' };

export default function AdminComplaints() {
  const [open, setOpen] = useState(true);
  const [list, setList] = useState<AdminComplaint[] | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(() => { setList(null); return listComplaints(open).then((r) => (r.ok ? setList(r.data) : setMsg({ tone: 'bad', text: r.error }))); }, [open]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Reklamacje" fallback="/admin" />
      <Segmented<'open' | 'closed'> label="Widok" value={open ? 'open' : 'closed'} onChange={(v) => setOpen(v === 'open')} options={[{ value: 'open', label: 'Otwarte' }, { value: 'closed', label: 'Zamknięte' }]} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {!list ? <Loading /> : list.length === 0 ? <Notice tone="ok">{open ? 'Brak otwartych reklamacji.' : 'Brak zamkniętych reklamacji.'}</Notice>
        : list.map((x) => <ComplaintCard key={x.id} x={x} onDone={(m) => { setMsg(m); load(); }} />)}
    </Screen>
  );
}

function ComplaintCard({ x, onDone }: { x: AdminComplaint; onDone: (m: { tone: 'ok' | 'bad'; text: string }) => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [status, setStatus] = useState<ComplaintStatus>(x.status === 'new' ? 'in_review' : x.status);
  const [response, setResponse] = useState(x.response ?? '');
  const [viewer, setViewer] = useState<number | null>(null);
  useEffect(() => { complaintFileUrls(x.files.map((f) => f.path)).then(setUrls); }, [x.files]);
  async function save() {
    const r = await updateComplaint(x.id, status, response);
    onDone(r.ok ? { tone: 'ok', text: 'Zapisano. Zgłaszający dostał powiadomienie.' } : { tone: 'bad', text: r.error });
  }
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2], alignItems: 'center' }}>
        <Text variant="h3" style={{ flex: 1 }}>{x.product}</Text>
        <Badge tone={x.status === 'accepted' || x.status === 'resolved' ? 'ok' : x.status === 'rejected' ? 'bad' : 'warn'} text={label[x.status]} />
      </View>
      <Text color="ink2">{x.company?.name ?? 'Klient'} · {x.user?.full_name ?? '—'}</Text>
      <Text>{x.description}</Text>
      <Text variant="small" color="muted">{new Date(x.created_at).toLocaleDateString('pl-PL')}{x.document_no ? ` · ${x.document_no}` : ''}</Text>
      {urls.length ? (
        <ScrollView horizontal contentContainerStyle={{ gap: space[2] }}>
          {urls.map((u, i) => (
            <Pressable key={u} accessibilityRole="imagebutton" accessibilityLabel={`Zdjęcie ${i + 1}, otwórz`} onPress={() => setViewer(i)}>
              <Image source={{ uri: u }} style={{ width: 120, height: 120, borderRadius: 12 }} contentFit="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <PhotoViewer key={viewer ?? -1} urls={urls} index={viewer} onClose={() => setViewer(null)} />
      <Segmented<ComplaintStatus> label="Stan" value={status} onChange={setStatus} options={[{ value: 'in_review', label: 'Rozpatr.' }, { value: 'accepted', label: 'Uznana' }, { value: 'rejected', label: 'Nieuznana' }, { value: 'resolved', label: 'Koniec' }]} />
      <TextField label="Odpowiedź dla klienta" value={response} onChangeText={setResponse} multiline style={{ minHeight: 96, textAlignVertical: 'top' }} />
      <Button title="Zapisz i powiadom" onPress={save} />
    </Card>
  );
}
