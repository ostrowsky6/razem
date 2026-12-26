import { space } from '@budmat/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image } from 'expo-image';
import { Alert, Pressable, View } from 'react-native';

import { PhotoViewer } from '@/components/PhotoViewer';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { useAuth } from '@/auth/AuthProvider';
import { answerQuestion, blockUser, canAnswer, communityRoleLabel, deleteEntry, getQuestion, timeAgo, type Entry, type QuestionDetail } from '@/data/community';
import { BackHeader, Badge, Button, Card, Loading, Notice, Screen, Text, TextField } from '@/ui';

function EntryActions({ entry, kind, questionId, onChanged }: { entry: Entry; kind: 'question' | 'answer'; questionId: string; onChanged: (deleted?: boolean) => void }) {
  const { profile } = useAuth();
  const mine = !!profile && entry.authorId === profile.id;
  const link = (label: string, onPress: () => void, danger?: boolean) => (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={{ minHeight: 48, justifyContent: 'center', paddingRight: space[4] }}>
      <Text variant="small" color={danger ? 'badInk' : 'link'} style={{ fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  if (mine) {
    return (
      <View style={{ flexDirection: 'row' }}>
        {link('Usuń', () => Alert.alert(kind === 'question' ? 'Usunąć pytanie?' : 'Usunąć odpowiedź?', 'Tego nie można cofnąć.', [
          { text: 'Anuluj', style: 'cancel' },
          { text: 'Usuń', style: 'destructive', onPress: async () => { const r = await deleteEntry(kind, entry.id, questionId); if (r.ok) onChanged(kind === 'question'); else Alert.alert('Błąd', r.error); } },
        ]), true)}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row' }}>
      {link('Zgłoś', () => router.push({ pathname: '/community/report', params: kind === 'question' ? { questionId: entry.id } : { answerId: entry.id } }))}
      {entry.authorId && profile ? link('Zablokuj autora', () => Alert.alert(`Zablokować: ${entry.authorName}?`, 'Nie zobaczysz jego pytań ani odpowiedzi. Możesz o tym napisać do Budmat, żeby to cofnąć.', [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Zablokuj', style: 'destructive', onPress: async () => { const r = await blockUser(entry.authorId!, profile.id); if (r.ok) onChanged(kind === 'question'); else Alert.alert('Błąd', r.error); } },
      ]), true) : null}
    </View>
  );
}

export default function QuestionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const [q, setQ] = useState<QuestionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await getQuestion(id);
    if (r.ok) { setQ(r.data); setError(null); } else setError(r.error);
  }, [id]);
  useLoadOnFocus(load);

  const changed = (gone?: boolean) => (gone ? router.back() : load());

  async function send() {
    if (!profile) return;
    setBusy(true);
    const r = await answerQuestion(id, answer, profile);
    setBusy(false);
    if (!r.ok) return setAnswerError(r.error);
    setAnswer('');
    setAnswerError(null);
    load();
  }

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Pytanie" fallback="/community" />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {!q && !error ? <Loading /> : null}
      {q ? (
        <>
          <Card>
            <Text variant="small" color="muted">{q.authorName} · {communityRoleLabel(q.authorRole)} · {timeAgo(q.createdAt)}</Text>
            {q.isHidden ? <Notice tone="warn">Wpis został zgłoszony i czeka na decyzję moderatora. Widzisz go tylko Ty.</Notice> : null}
            <Text variant="bodyStrong" style={{ fontSize: 18, lineHeight: 26 }}>{q.body}</Text>
            {q.photoUrls.length ? (
              <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
                {q.photoUrls.map((u, i) => (
                  <Pressable key={u} accessibilityRole="imagebutton" accessibilityLabel={`Zdjęcie ${i + 1} do pytania, otwórz na pełnym ekranie`} onPress={() => setViewer(i)}>
                    <Image source={{ uri: u, cacheKey: q.photoPaths[i] }} style={{ width: 104, height: 104, borderRadius: 10 }} contentFit="cover" cachePolicy="memory-disk" transition={150} recyclingKey={q.photoPaths[i]} />
                  </Pressable>
                ))}
              </View>
            ) : null}
            <EntryActions entry={q} kind="question" questionId={q.id} onChanged={changed} />
          </Card>
          <PhotoViewer key={viewer ?? -1} urls={q.photoUrls} index={viewer} onClose={() => setViewer(null)} />

          <Text variant="h2" accessibilityRole="header">
            {q.answers.length === 0 ? 'Brak odpowiedzi' : q.answers.length === 1 ? '1 odpowiedź' : `${q.answers.length} odpowiedzi`}
          </Text>
          {q.answers.map((a) => (
            <Card key={a.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' }}>
                <Text variant="bodyStrong">{a.authorName}</Text>
                <Badge tone={a.authorRole === 'klient' ? 'info' : 'accent'} text={communityRoleLabel(a.authorRole)} />
                <Text variant="small" color="muted">{timeAgo(a.createdAt)}</Text>
              </View>
              {a.isHidden ? <Notice tone="warn">Odpowiedź czeka na moderację. Widzisz ją tylko Ty.</Notice> : null}
              <Text>{a.body}</Text>
              <EntryActions entry={a} kind="answer" questionId={q.id} onChanged={changed} />
            </Card>
          ))}

          {canAnswer(profile?.role) ? (
            <Card>
              <Text variant="bodyStrong">Twoja odpowiedź</Text>
              <TextField label="Odpowiedź" value={answer} onChangeText={setAnswer} multiline maxLength={4000} error={answerError} placeholder="Podziel się doświadczeniem z budowy" />
              <Button title="Wyślij odpowiedź" onPress={send} loading={busy} />
            </Card>
          ) : (
            <Notice tone="info" title="Odpowiadają wykonawcy">Na pytania odpowiadają wykonawcy z programu Razem więcej. Dostaniesz powiadomienie, gdy ktoś odpowie.</Notice>
          )}
        </>
      ) : null}
    </Screen>
  );
}
