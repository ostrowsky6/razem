import { space } from '@budmat/theme';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { communityRoleLabel, listQuestions, timeAgo, type Filter, type Question } from '@/data/community';
import { AppHeader, Badge, Button, Card, Notice, Screen, Segmented, Text } from '@/ui';

export default function CommunityScreen() {
  const { status, profile } = useAuth();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>(params.filter === 'moje' ? 'moje' : 'wszystkie');
  const [items, setItems] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (status !== 'signedIn') return;
    const r = await listQuestions(filter, profile?.id ?? null);
    if (r.ok) { setItems(r.data); setError(null); } else setError(r.error);
  }, [filter, status, profile?.id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (status !== 'signedIn') {
    return (
      <Screen>
        <AppHeader />
        <Text variant="h1" accessibilityRole="header">Społeczność</Text>
        <Card>
          <Text variant="h3">Zapytaj wykonawców Budmat</Text>
          <Text color="ink2">Masz pytanie o dach, rynny albo elewację? Wykonawcy z programu Razem więcej odpowiedzą na nie w Społeczności.</Text>
          <Button title="Zaloguj się" onPress={() => router.push('/login')} />
          <Button title="Załóż konto" variant="secondary" onPress={() => router.push('/register?type=prywatne')} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space[3] }}>
        <View style={{ flex: 1 }}>
          <Text variant="label" color="accentInk">Pytania i odpowiedzi</Text>
          <Text variant="h1" accessibilityRole="header">Społeczność</Text>
        </View>
      </View>
      <Button title="Zadaj pytanie" onPress={() => router.push('/community/ask')} />
      <Segmented<Filter>
        label="Pokaż pytania"
        value={filter}
        onChange={setFilter}
        options={[{ value: 'wszystkie', label: 'Wszystkie' }, { value: 'otwarte', label: 'Bez odpowiedzi' }, { value: 'moje', label: 'Moje' }]}
      />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      {items === null && !error ? <Text color="muted" accessibilityLiveRegion="polite">Wczytywanie…</Text> : null}
      {items?.length === 0 ? (
        <Text color="muted">{filter === 'moje' ? 'Nie zadałeś jeszcze pytania.' : filter === 'otwarte' ? 'Wszystkie pytania mają odpowiedzi.' : 'Nie ma jeszcze pytań. Zadaj pierwsze.'}</Text>
      ) : null}
      {items?.map((q) => (
        <Pressable
          key={q.id}
          accessibilityRole="button"
          accessibilityLabel={`Pytanie: ${q.body}. ${q.answersCount ? `${q.answersCount} odpowiedzi` : 'Bez odpowiedzi'}`}
          onPress={() => router.push(`/community/${q.id}`)}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2] }}>
              <Text variant="small" color="muted" style={{ flex: 1 }}>
                {q.authorName} · {communityRoleLabel(q.authorRole)} · {timeAgo(q.createdAt)}
              </Text>
              {q.isHidden ? <Badge tone="warn" text="Do moderacji" /> : q.answersCount ? <Badge tone="ok" text="Z odpowiedzią" /> : <Badge tone="info" text="Otwarte" />}
            </View>
            <Text variant="bodyStrong" numberOfLines={3}>{q.body}</Text>
            <Text variant="small" color="muted">
              {q.answersCount === 0 ? 'Czeka na odpowiedź' : q.answersCount === 1 ? '1 odpowiedź' : `${q.answersCount} odpowiedzi`}
              {q.photoPaths.length ? ` · zdjęcia: ${q.photoPaths.length}` : ''}
            </Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
