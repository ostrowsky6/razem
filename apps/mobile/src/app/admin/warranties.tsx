import { space } from '@budmat/theme';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { PhotoViewer } from '@/components/PhotoViewer';
import { decideWarranty, listWarranties, warrantyFileUrl, type AdminWarranty } from '@/data/admin';
import { useTheme } from '@/theme/ThemeProvider';
import { BackHeader, Badge, Button, Card, Icon, Loading, Notice, Screen, Segmented, Text, TextField } from '@/ui';

const plDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('pl-PL') : '—');
const plusYears = (from: string | null, y: number) => { const d = from ? new Date(from) : new Date(); d.setFullYear(d.getFullYear() + y); return d.toISOString().slice(0, 10); };

export default function AdminWarranties() {
  const [tab, setTab] = useState<'pending' | 'done'>('pending');
  const [list, setList] = useState<AdminWarranty[] | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(() => { setList(null); return listWarranties(tab).then((r) => (r.ok ? setList(r.data) : setMsg({ tone: 'bad', text: r.error }))); }, [tab]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Gwarancje" fallback="/admin" />
      <Segmented<'pending' | 'done'> label="Widok" value={tab} onChange={setTab} options={[{ value: 'pending', label: 'Do weryfikacji' }, { value: 'done', label: 'Rozpatrzone' }]} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {!list ? <Loading /> : list.length === 0 ? <Notice tone="ok">{tab === 'pending' ? 'Brak gwarancji do sprawdzenia.' : 'Brak rozpatrzonych gwarancji.'}</Notice>
        : list.map((w) => <WarrantyCard key={w.id} w={w} onDone={(t) => { setMsg(t); load(); }} />)}
    </Screen>
  );
}

function WarrantyCard({ w, onDone }: { w: AdminWarranty; onDone: (m: { tone: 'ok' | 'bad'; text: string }) => void }) {
  const { c } = useTheme();
  const [url, setUrl] = useState<string | null>(null);
  const [until, setUntil] = useState(plusYears(w.purchase_date, 10));
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const pdf = w.file_path?.endsWith('.pdf');
  useEffect(() => { if (w.file_path) warrantyFileUrl(w.file_path).then(setUrl); }, [w.file_path]);

  async function decide(approve: boolean) {
    setBusy(true);
    const r = await decideWarranty(w.id, approve, { validUntil: until, note, points: Number(points) || 0 });
    setBusy(false);
    onDone(r.ok ? { tone: 'ok', text: approve ? `Zatwierdzono: ${w.product}. Zgłaszający dostał powiadomienie.` : `Odrzucono: ${w.product}.` } : { tone: 'bad', text: r.error });
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[2] }}>
        <Text variant="h3" style={{ flex: 1 }}>{w.product}</Text>
        {w.status !== 'pending' ? <Badge tone={w.status === 'active' ? 'ok' : 'bad'} text={w.status === 'active' ? 'Aktywna' : 'Odrzucona'} /> : null}
      </View>
      <Text color="ink2">{w.company?.name ?? 'Firma'} · {w.submitter?.full_name ?? '—'}</Text>
      <Text variant="small" color="muted">Faktura {w.document_no} · zakup {plDate(w.purchase_date)} · zgłoszono {plDate(w.created_at)}</Text>
      {!w.file_path ? <Notice tone="warn">Brak załączonej faktury.</Notice> : pdf ? (
        <Button title="Otwórz fakturę (PDF)" variant="secondary" disabled={!url} onPress={() => url && Linking.openURL(url)} />
      ) : (
        <Pressable accessibilityRole="imagebutton" accessibilityLabel="Faktura, otwórz na pełnym ekranie" onPress={() => url && setViewer(0)}
          style={{ borderRadius: 12, overflow: 'hidden', backgroundColor: c.fill, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          {url ? <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="contain" /> : <Icon name="doc" color={c.muted} size={32} />}
        </Pressable>
      )}
      {url && !pdf ? <PhotoViewer key={viewer ?? -1} urls={[url]} index={viewer} onClose={() => setViewer(null)} /> : null}
      {w.status === 'pending' ? (
        <>
          <TextField label="Ważna do (RRRR-MM-DD)" value={until} onChangeText={setUntil} keyboardType="numbers-and-punctuation" />
          <TextField label="Punkty za zakup (opcjonalnie)" value={points} onChangeText={setPoints} keyboardType="number-pad" placeholder="0" />
          <TextField label="Uwagi lub powód odrzucenia" value={note} onChangeText={setNote} hint="Przy odrzuceniu wymagane. Zobaczy je zgłaszający." />
          <View style={{ flexDirection: 'row', gap: space[2] }}>
            <View style={{ flex: 1 }}><Button title="Zatwierdź" onPress={() => decide(true)} loading={busy} /></View>
            <View style={{ flex: 1 }}><Button title="Odrzuć" variant="danger" onPress={() => decide(false)} disabled={busy} /></View>
          </View>
        </>
      ) : (
        <Text variant="small" color="muted">{w.status === 'active' ? `Ważna do ${plDate(w.valid_until)}` : 'Odrzucona'}{w.decision_note ? ` · ${w.decision_note}` : ''}</Text>
      )}
    </Card>
  );
}
