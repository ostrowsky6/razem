import { countdown, plural } from '@budmat/core';
import { brand, roleLabel, space } from '@budmat/theme';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { getOverview, type Overview } from '@/data/admin';
import { listQuestions } from '@/data/community';
import { listOrders, orderStatusLabel, type Order } from '@/data/loyalty';
import { useEvent } from '@/data/useEvent';
import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { useProgram } from '@/data/useProgram';
import { useTheme } from '@/theme/ThemeProvider';
import { AppHeader, Button, Card, Icon, QuickAction, Screen, TaskRow, Text } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');

/** Start: karta programu, szybkie akcje i bieżące sprawy (układ jak lista paczek w InPost). */
export default function StartScreen() {
  const { c } = useTheme();
  const { status, profile, application } = useAuth();
  const member = !!profile?.companyName;
  const admin = profile?.role === 'admin';
  const { data: program, reload: reloadProgramMember } = useProgram(member);
  const event = useEvent();
  const [orders, setOrders] = useState<Order[]>([]);
  const [myAnswers, setMyAnswers] = useState(0);
  const [todo, setTodo] = useState<Overview | null>(null);
  const [todoErr, setTodoErr] = useState<string | null>(null);

  const lastLoad = useRef(0);
  const load = useCallback(async (force = true) => {
    // Powrót na Start co chwilę nie pobiera wszystkiego od nowa: najwyżej co 30 s, chyba że użytkownik przeciągnie w dół.
    if (!force && Date.now() - lastLoad.current < 30_000) return;
    lastLoad.current = Date.now();
    await Promise.all([
      member ? listOrders().then((r) => { if (r.ok) setOrders(r.data); }) : null,
      status === 'signedIn' ? listQuestions('moje', profile?.id ?? null).then((r) => { if (r.ok) setMyAnswers(r.data.filter((q) => q.answersCount > 0).length); }) : null,
      admin ? getOverview().then((r) => (r.ok ? (setTodo(r.data), setTodoErr(null)) : setTodoErr(r.error))) : null,
      force && member ? reloadProgramMember() : null,
    ]);
  }, [member, status, profile?.id, admin]); // eslint-disable-line react-hooks/exhaustive-deps
  // Inne konto lub rola: pobierz od nowa bez czekania na 30 s.
  useEffect(() => { lastLoad.current = 0; }, [member, admin, profile?.id]);
  const loadIfStale = useCallback(() => load(false), [load]);
  useLoadOnFocus(loadIfStale);

  const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
  const pendingWarranties = !member ? 0 : program?.warranties.filter((w) => w.status === 'pending').length ?? 0;
  const firstName = profile?.fullName.split(' ')[0];
  const adminOpen = todo ? todo.applications + todo.warranties + todo.redemptions + todo.reports + todo.complaints : 0;

  const tasks: React.ComponentProps<typeof TaskRow>[] = [];
  active.slice(0, 2).forEach((o) => tasks.push({
    icon: 'truck', title: o.number, href: `/orders/${o.id}`,
    detail: o.plannedDate ? `Dostawa ${new Date(o.plannedDate).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}` : o.summary ?? undefined,
    status: orderStatusLabel[o.status], tone: o.status === 'shipping' || o.status === 'ready' ? 'ok' : 'info',
  }));
  if (pendingWarranties) tasks.push({ icon: 'shield', title: pendingWarranties === 1 ? 'Gwarancja w weryfikacji' : `Gwarancje w weryfikacji: ${pendingWarranties}`, detail: 'Damy znać, gdy Budmat ją zatwierdzi', href: '/program', status: 'Czeka', tone: 'warn' });
  if (application?.status === 'pending') tasks.push({ icon: 'building', title: 'Wniosek do programu', detail: application.companyName, href: '/program', status: 'Weryfikacja', tone: 'warn' });
  if (myAnswers) tasks.push({ icon: 'chat', title: myAnswers === 1 ? 'Masz odpowiedź na pytanie' : `Odpowiedzi na Twoje pytania: ${myAnswers}`, detail: 'Społeczność', href: { pathname: '/community', params: { filter: 'moje' } }, status: 'Nowe', tone: 'accent' });

  return (
    <Screen onRefresh={() => load(true)}>
      <AppHeader />
      <View style={{ gap: 2 }}>
        <Text variant="h1" accessibilityRole="header">{firstName ? `Dzień dobry, ${firstName}` : 'Budmat razem więcej'}</Text>
        {profile ? <Text color="muted">{profile.companyName ? `${profile.companyName} · ${roleLabel[profile.role]}` : roleLabel[profile.role]}</Text> : null}
      </View>

      {admin ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Panel Budmat, ${adminOpen} spraw do obsłużenia`} onPress={() => router.push('/admin')}
          style={({ pressed }) => [styles.admin, { borderColor: c.line2, backgroundColor: pressed ? c.fill : c.surface }]}>
          <View style={[styles.adminIcon, { backgroundColor: c.navy }]}><Icon name="key" color={brand.onNavy} size={22} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">Panel Budmat</Text>
            <Text variant="small" color="muted" numberOfLines={2}>
              {todo ? (adminOpen ? [todo.warranties && `gwarancje: ${todo.warranties}`, todo.applications && `wnioski: ${todo.applications}`, todo.redemptions && `nagrody: ${todo.redemptions}`, todo.reports && `zgłoszenia: ${todo.reports}`, todo.complaints && `reklamacje: ${todo.complaints}`].filter(Boolean).join(' · ') : 'Wszystko obsłużone') : todoErr ?? 'Wczytywanie…'}
            </Text>
          </View>
          {adminOpen ? <View style={[styles.count, { backgroundColor: c.accent }]}><Text variant="label" style={{ color: c.onAccent }}>{adminOpen}</Text></View> : null}
        </Pressable>
      ) : null}

      {member ? (
        <View style={styles.memberCard} accessible accessibilityLabel={`Karta Razem więcej, ${profile?.companyName}, ${program ? pl.format(program.points) : ''} punktów`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong" style={{ color: brand.onNavy }} numberOfLines={1}>{profile?.companyName}</Text>
              <Text variant="small" style={{ color: brand.onNavyMuted }}>{profile?.fullName}</Text>
            </View>
            <Text variant="label" style={{ color: brand.onNavyAccent }}>Razem więcej</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[2], marginTop: space[3] }}>
            <Text style={{ color: brand.onNavy, fontSize: 40, lineHeight: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{program ? pl.format(program.points) : '…'}</Text>
            <Text style={{ color: brand.onNavyMuted }}>pkt</Text>
          </View>
          {program?.lastAward ? <Text variant="small" style={{ color: brand.onNavyMuted }}>+{pl.format(program.lastAward)} pkt w ostatnich 30 dniach</Text> : null}
          <View style={{ flexDirection: 'row', gap: space[2], marginTop: space[3] }}>
            <View style={{ flex: 1 }}><Button title="Pokaż kod QR" onPress={() => router.push('/card')} accessibilityHint="Kod do zeskanowania przy kasie w oddziale" /></View>
            <View style={{ flex: 1 }}><Button title="Nagrody" variant="onDark" onPress={() => router.push('/rewards')} /></View>
          </View>
        </View>
      ) : !admin ? (
        <Card>
          <Text variant="h3">{application?.status === 'pending' ? 'Wniosek w weryfikacji' : 'Dołącz do programu Razem więcej'}</Text>
          <Text color="ink2">
            {application?.status === 'pending' ? `${application.companyName}: damy znać, gdy Budmat zatwierdzi firmę.` : 'Punkty za zakupy, nagrody, gwarancje z faktur i śledzenie zamówień na budowę.'}
          </Text>
          {application?.status !== 'pending' ? <Button title="Dołącz do programu" onPress={() => router.push(status === 'signedIn' ? '/join' : '/register?type=firma')} /> : null}
        </Card>
      ) : null}

      {admin ? (
        <View style={styles.actions} accessibilityRole="menu" accessibilityLabel="Skróty panelu Budmat">
          <QuickAction icon="shield" label="Gwarancje" href="/admin/warranties" badge={todo?.warranties || undefined} />
          <QuickAction icon="building" label="Wnioski" href="/admin/applications" badge={todo?.applications || undefined} />
          <QuickAction icon="gift" label="Nagrody" href="/admin/rewards" badge={todo?.redemptions || undefined} />
          <QuickAction icon="users" label="Konta" href="/admin/users" />
        </View>
      ) : null}

      <View style={styles.actions} accessibilityRole="menu">
        {member ? (
          <>
            <QuickAction icon="truck" label="Zamówienia" href="/orders" badge={active.length || undefined} />
            <QuickAction icon="shield" label="Gwarancja" href="/warranty/new" />
            <QuickAction icon="alert" label="Reklamacja" href="/complaints" />
            <QuickAction icon="pin" label="Oddziały" href="/branches" />
          </>
        ) : (
          <>
            <QuickAction icon="chat" label="Zapytaj" href="/community/ask" />
            <QuickAction icon="pin" label="Oddziały" href="/branches" />
            <QuickAction icon="alert" label="Reklamacja" href="/complaints" />
            <QuickAction icon="calendar" label="Konferencja" href="/conference" />
          </>
        )}
      </View>

      {tasks.length ? (
        <View style={{ gap: space[2] }}>
          <Text variant="h3" accessibilityRole="header">Twoje sprawy</Text>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {tasks.map((t, i) => <TaskRow key={t.title + i} {...t} last={i === tasks.length - 1} />)}
          </Card>
        </View>
      ) : null}

      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        <TaskRow icon="calendar" title="Konferencja Razem więcej" detail={`${event.date} · ${event.venue}`} href="/conference"
          status={(() => { const l = countdown(event.startsAt); return l ? `za ${l.days} ${plural(l.days, 'dzień', 'dni', 'dni')}` : undefined; })()} tone="accent" />
        <TaskRow icon="users" title="Społeczność" detail="Inwestorzy pytają, wykonawcy odpowiadają" href="/community" last />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  memberCard: { backgroundColor: brand.navyCard, borderRadius: 20, padding: space[5], gap: 2, shadowColor: brand.shadow, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  actions: { flexDirection: 'row', gap: space[2], paddingTop: space[1] },
  admin: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderWidth: 1, borderRadius: 16, padding: space[4], minHeight: 72 },
  adminIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
});
