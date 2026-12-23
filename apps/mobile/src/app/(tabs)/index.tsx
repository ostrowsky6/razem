import { space } from '@budmat/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { listQuestions } from '@/data/community';
import { listOrders, orderStatusLabel, type Order } from '@/data/loyalty';
import { useEvent } from '@/data/useEvent';
import { useProgram } from '@/data/useProgram';
import { AppHeader, Badge, Button, Card, Screen, Text, Tile } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');

/** Start: wszystko, co ważne, na jednym ekranie (jak lista paczek w InPost). */
export default function StartScreen() {
  const { status, profile, application } = useAuth();
  const member = !!profile?.companyName;
  const { data: program } = useProgram(member);
  const event = useEvent();
  const [orders, setOrders] = useState<Order[]>([]);
  const [myAnswers, setMyAnswers] = useState(0);

  useFocusEffect(useCallback(() => {
    if (member) listOrders().then((r) => r.ok && setOrders(r.data));
    if (status === 'signedIn') listQuestions('moje', profile?.id ?? null).then((r) => r.ok && setMyAnswers(r.data.filter((q) => q.answersCount > 0).length));
  }, [member, status, profile?.id]));

  const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
  const firstName = profile?.fullName.split(' ')[0];

  return (
    <Screen>
      <AppHeader />
      <Text variant="h1" accessibilityRole="header">{firstName ? `Dzień dobry, ${firstName}` : 'Budmat razem więcej'}</Text>

      {member ? (
        <LinearGradient colors={['#0F132B', '#1B2142', '#262C58']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 16, padding: space[5], gap: space[2] }}>
          <Text variant="small" style={{ color: '#D5D9E8' }}>{profile?.companyName} · punkty firmy</Text>
          <Text variant="display" style={{ color: '#FFFFFF' }}>{program ? pl.format(program.points) : '…'} <Text style={{ color: '#D5D9E8' }}>pkt</Text></Text>
          <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[2] }}>
            <View style={{ flex: 1 }}><Button title="Karta QR" onPress={() => router.push('/card')} accessibilityHint="Pokazuje kod QR do zeskanowania przy kasie" /></View>
            <View style={{ flex: 1 }}><Button title="Nagrody" variant="onDark" onPress={() => router.push('/rewards')} /></View>
          </View>
        </LinearGradient>
      ) : (
        <Card>
          <Text variant="h3">{application?.status === 'pending' ? 'Wniosek w weryfikacji' : 'Dołącz do programu Razem więcej'}</Text>
          <Text color="ink2">
            {application?.status === 'pending' ? `${application.companyName}: damy znać, gdy Budmat zatwierdzi firmę.` : 'Punkty za zakupy, nagrody, gwarancje z faktur i śledzenie zamówień na budowę.'}
          </Text>
          {application?.status !== 'pending' ? <Button title="Dołącz do programu" onPress={() => router.push(status === 'signedIn' ? '/join' : '/register?type=firma')} /> : null}
        </Card>
      )}

      {active[0] ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Zamówienie ${active[0].number}, ${orderStatusLabel[active[0].status]}`} onPress={() => router.push(`/orders/${active[0].id}`)}>
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space[2] }}>
              <Text variant="label" color="accentInk">Twoje zamówienie</Text>
              <Badge tone={active[0].status === 'shipping' || active[0].status === 'ready' ? 'ok' : 'info'} text={orderStatusLabel[active[0].status]} />
            </View>
            <Text variant="bodyStrong">{active[0].number}</Text>
            {active[0].summary ? <Text color="ink2" numberOfLines={2}>{active[0].summary}</Text> : null}
            {active[0].plannedDate ? <Text variant="small" color="muted">Planowana dostawa: {new Date(active[0].plannedDate).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</Text> : null}
          </Card>
        </Pressable>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
        {member ? <Tile title="Zamówienia" subtitle="Statusy dostaw na budowę" href="/orders" badge={active.length || undefined} /> : null}
        {member ? <Tile title="Gwarancje" subtitle="Zgłoś gwarancję ze zdjęciem faktury" href="/warranty/new" /> : null}
        {status === 'signedIn' ? <Tile title="Reklamacje" subtitle="Zgłoś problem z produktem" href="/complaints" /> : null}
        <Tile title="Oddziały" subtitle="Najbliższy Budmat, godziny, telefon" href="/branches" />
        <Tile title="Społeczność" subtitle={myAnswers ? 'Masz odpowiedzi na swoje pytania' : 'Zapytaj wykonawców'} href="/community" badge={myAnswers || undefined} />
        {!member ? <Tile title="Konferencja" subtitle={event.date} href="/conference" /> : null}
      </View>

      <Pressable accessibilityRole="button" accessibilityLabel={`${event.title}, ${event.date}, ${event.venue}`} onPress={() => router.push('/conference')}>
        <LinearGradient colors={['#B3141F', '#8E0F18']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 16, padding: space[5], gap: space[1] }}>
          <Text variant="label" style={{ color: '#FFD9DC' }}>Nadchodzące wydarzenie</Text>
          <Text variant="h2" style={{ color: '#FFFFFF' }}>{event.title}</Text>
          <Text style={{ color: '#FFE5E7' }}>{event.date} · {event.venue}</Text>
          <Text variant="bodyStrong" style={{ color: '#FFFFFF', marginTop: space[1] }}>Agenda i zapisy →</Text>
        </LinearGradient>
      </Pressable>
    </Screen>
  );
}
