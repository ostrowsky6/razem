import { space } from '@budmat/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { useAuth } from '@/auth/AuthProvider';
import { communityRoleLabel, listQuestions, timeAgo, type Filter, type Question } from '@/data/community';
import { useTheme } from '@/theme/ThemeProvider';
import { AppHeader, Badge, Button, Card, Empty, ErrorState, Loading, Screen, Segmented, Text } from '@/ui';

export default function CommunityScreen() {
  const { status, profile } = useAuth();
  const { c } = useTheme();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState<Filter>(params.filter === 'moje' ? 'moje' : 'wszystkie');
  const [items, setItems] = useState<Question[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (status !== 'signedIn') return;
    const r = await listQuestions(filter, profile?.id ?? null);
    if (r.ok) { setItems(r.data); setError(null); } else setError(r.error);
  }, [filter, status, profile?.id]);

  useLoadOnFocus(load);

  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => { setRefreshing(true); try { await load(); } finally { setRefreshing(false); } }, [load]);
  const changeFilter = (f: Filter) => { setItems(null); setFilter(f); };

  // Lista wirtualizowana: rysuje tylko widoczne pytania, więc przewijanie zostaje płynne przy setkach wpisów.
  const header = (
    <View style={{ gap: space[3], paddingBottom: space[3] }}>
      <AppHeader />
      <View>
        <Text variant="label" color="accentInk">Pytania i odpowiedzi</Text>
        <Text variant="h1" accessibilityRole="header">Społeczność</Text>
      </View>
      <Button title="Zadaj pytanie" onPress={() => router.push('/community/ask')} />
      <Segmented<Filter>
        label="Pokaż pytania"
        value={filter}
        onChange={changeFilter}
        options={[{ value: 'wszystkie', label: 'Wszystkie' }, { value: 'otwarte', label: 'Bez odpowiedzi' }, { value: 'moje', label: 'Moje' }]}
      />
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {items === null && !error ? <Loading /> : null}
      {items?.length === 0 ? (
        <Empty
          title={filter === 'moje' ? 'Nie zadałeś jeszcze pytania' : filter === 'otwarte' ? 'Wszystkie pytania mają odpowiedzi' : 'Nie ma jeszcze pytań'}
          text={filter === 'otwarte' ? 'Zajrzyj później albo przejrzyj wszystkie pytania.' : 'Opisz problem z dachem, rynnami albo elewacją. Wykonawcy z programu odpowiedzą.'}
          action={filter === 'otwarte' ? { title: 'Pokaż wszystkie', onPress: () => changeFilter('wszystkie') } : { title: 'Zadaj pytanie', onPress: () => router.push('/community/ask') }}
        />
      ) : null}
    </View>
  );

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        data={items ?? []}
        keyExtractor={(q) => q.id}
        renderItem={({ item }) => <QuestionRow q={item} />}
        ListHeaderComponent={header}
        ItemSeparatorComponent={Gap}
        contentContainerStyle={{ paddingHorizontal: space[4], paddingBottom: space[8] }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.accent} colors={[c.accent]} />}
        initialNumToRender={8}
        windowSize={7}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}

const Gap = () => <View style={{ height: space[3] }} />;

const QuestionRow = memo(function QuestionRow({ q }: { q: Question }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Pytanie: ${q.body}. ${q.answersCount ? `${q.answersCount} odpowiedzi` : 'Bez odpowiedzi'}`}
      onPress={() => router.push(`/community/${q.id}`)}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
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
  );
});
