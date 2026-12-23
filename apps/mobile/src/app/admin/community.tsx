import { roleLabel, space } from '@budmat/theme';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { listAllQuestions, listReports, moderate, setQuestionHidden, type AdminQuestion, type AdminReport } from '@/data/admin';
import { BackHeader, Badge, Button, Card, Notice, Screen, Segmented, Text } from '@/ui';

const reason: Record<AdminReport['reason'], string> = { spam: 'Spam lub reklama', offensive: 'Obraźliwe treści', false_info: 'Nieprawdziwe informacje', privacy: 'Dane osobowe', other: 'Inny powód' };

export default function AdminCommunity() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<'reports' | 'all'>('reports');
  const [reports, setReports] = useState<AdminReport[] | null>(null);
  const [qs, setQs] = useState<AdminQuestion[] | null>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(() => {
    if (tab === 'reports') listReports().then((r) => (r.ok ? setReports(r.data) : setMsg({ tone: 'bad', text: r.error })));
    else listAllQuestions().then((r) => (r.ok ? setQs(r.data) : setMsg({ tone: 'bad', text: r.error })));
  }, [tab]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function act(r: AdminReport, a: 'remove' | 'dismiss') {
    const x = await moderate(r, a, profile!.id);
    setMsg(x.ok ? { tone: 'ok', text: a === 'remove' ? 'Wpis ukryty, zgłoszenia zamknięte.' : 'Zgłoszenie odrzucone, wpis zostaje.' } : { tone: 'bad', text: x.error });
    load();
  }
  async function toggle(q: AdminQuestion) {
    const x = await setQuestionHidden(q.id, !q.is_hidden);
    setMsg(x.ok ? { tone: 'ok', text: q.is_hidden ? 'Pytanie znów widoczne.' : 'Pytanie ukryte.' } : { tone: 'bad', text: x.error });
    load();
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Społeczność" fallback="/admin" />
      <Segmented<'reports' | 'all'> label="Widok" value={tab} onChange={setTab} options={[{ value: 'reports', label: 'Zgłoszenia' }, { value: 'all', label: 'Wszystkie pytania' }]} />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {tab === 'reports' ? (
        !reports ? <Text color="muted">Wczytywanie…</Text> : reports.length === 0 ? <Notice tone="ok">Brak nowych zgłoszeń.</Notice> : reports.map((r) => {
          const e = r.answer ?? r.question;
          return (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
                <Badge tone="bad" text={reason[r.reason]} />
                <Badge tone="info" text={r.answer ? 'Odpowiedź' : 'Pytanie'} />
                {e?.is_hidden ? <Badge tone="warn" text="Ukryte" /> : null}
              </View>
              <Text>{e?.body ?? 'Wpis usunięty.'}</Text>
              <Text variant="small" color="muted">{e?.author_name ?? '—'} · zgłoszono {new Date(r.created_at).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' })}</Text>
              <View style={{ flexDirection: 'row', gap: space[2] }}>
                <View style={{ flex: 1 }}><Button title="Ukryj wpis" variant="danger" onPress={() => act(r, 'remove')} /></View>
                <View style={{ flex: 1 }}><Button title="Zostaw" variant="secondary" onPress={() => act(r, 'dismiss')} /></View>
              </View>
            </Card>
          );
        })
      ) : (
        !qs ? <Text color="muted">Wczytywanie…</Text> : qs.length === 0 ? <Notice tone="info">Brak pytań.</Notice> : qs.map((q) => (
          <Card key={q.id}>
            <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
              <Badge tone="info" text={`${q.answers?.[0]?.count ?? 0} odp.`} />
              {q.is_hidden ? <Badge tone="warn" text="Ukryte" /> : null}
            </View>
            <Text numberOfLines={4}>{q.body}</Text>
            <Text variant="small" color="muted">{q.author_name ?? '—'}{q.author_role ? ` · ${roleLabel[q.author_role]}` : ''} · {new Date(q.created_at).toLocaleDateString('pl-PL')}</Text>
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              <View style={{ flex: 1 }}><Button title="Otwórz" variant="secondary" onPress={() => router.push(`/community/${q.id}`)} /></View>
              <View style={{ flex: 1 }}><Button title={q.is_hidden ? 'Pokaż' : 'Ukryj'} variant={q.is_hidden ? 'secondary' : 'danger'} onPress={() => toggle(q)} /></View>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
