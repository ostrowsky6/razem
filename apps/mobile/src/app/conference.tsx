import { budmatFacts, countdown, plural } from '@budmat/core';
import { brand, space } from '@budmat/theme';
import { memo, useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { useEvent } from '@/data/useEvent';
import { useTheme } from '@/theme/ThemeProvider';
import { BackHeader, Button, Card, Chevron, Screen, tap, Text } from '@/ui';

/**
 * Licznik jako osobny komponent: co sekundę przerysowuje się tylko on, a nie cały ekran z agendą
 * (wcześniej to dawało zacięcia przy przewijaniu). Czytnik ekranu dostaje dni i godziny, bez sekund.
 */
const Countdown = memo(function Countdown({ startsAt, venue }: { startsAt: string | null; venue: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = countdown(startsAt, now);
  if (!startsAt) return null;
  if (!left) return <Text variant="bodyStrong" style={{ color: brand.onNavy }}>Konferencja trwa. Do zobaczenia{venue ? `: ${venue}` : ''}!</Text>;
  const cells = [
    { n: left.days, l: plural(left.days, 'dzień', 'dni', 'dni'), pad: 1 },
    { n: left.hours, l: plural(left.hours, 'godzina', 'godziny', 'godzin'), pad: 1 },
    { n: left.minutes, l: 'min', pad: 2 },
    { n: left.seconds, l: 's', pad: 2 },
  ];
  const when = new Date(startsAt).toLocaleString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' });
  return (
    <View style={{ gap: space[2], marginTop: space[2] }}>
      <Text variant="small" style={{ color: brand.onNavySoft }}>Do rozpoczęcia zostało</Text>
      <View accessible accessibilityRole="timer" accessibilityLabel={`Do konferencji zostało ${left.days} ${cells[0].l} i ${left.hours} ${cells[1].l}`} style={{ flexDirection: 'row', gap: space[2] }}>
        {cells.map((x) => (
          <View key={x.l} style={styles.cell}>
            <Text style={styles.num}>{String(x.n).padStart(x.pad, '0')}</Text>
            <Text variant="small" style={{ color: brand.onNavyMuted }}>{x.l}</Text>
          </View>
        ))}
      </View>
      <Text variant="small" style={{ color: brand.onNavySoft }}>Start: {when}</Text>
    </View>
  );
});

export default function ConferenceScreen() {
  const { c } = useTheme();
  const e = useEvent();
  // Pierwszy punkt otwarty, żeby było widać, że agenda się rozwija (jak na webie).
  const [open, setOpen] = useState<number | null>(0);
  const toggle = (i: number) => { tap(); setOpen((cur) => (cur === i ? null : i)); };
  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: space[4] }}><BackHeader title="Konferencja" fallback="/" /></View>

      {/* Stałe granatowe tło Budmat (tokeny brand, identyczne w obu motywach). */}
      <View style={styles.hero}>
        <View style={{ gap: 0 }}>
          <Text style={{ color: brand.onNavy, fontSize: 40, lineHeight: 44, fontWeight: '300' }}>Razem</Text>
          <Text accessibilityRole="header" style={{ color: brand.onNavy, fontSize: 40, lineHeight: 44, fontWeight: '900' }}>więcej.</Text>
        </View>
        <Text style={{ color: brand.onNavyMuted }}>Konferencja Budmat 2027 · {e.date} · {e.venue}</Text>

        <Countdown startsAt={e.startsAt} venue={e.venue} />

        {e.registrationUrl ? (
          <Button title="Zapisz się na konferencję" accessibilityHint="Otwiera formularz zgłoszenia w przeglądarce" onPress={() => Linking.openURL(e.registrationUrl!)} />
        ) : null}
      </View>

      <View style={{ paddingHorizontal: space[4], gap: space[3] }}>
        {e.description ? <Text color="ink2">{e.description}</Text> : null}
        <Text variant="h2" accessibilityRole="header">Co przed nami</Text>
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          {e.agenda.map((a, i) => {
            const isOpen = open === i;
            return (
              <View key={a.time + a.title} style={i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line } : undefined}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${a.time}, ${a.title}`} accessibilityHint={a.description ? 'Pokazuje szczegóły' : undefined}
                  onPress={() => a.description && toggle(i)} hitSlop={4}
                  style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.fill : 'transparent' }]}>
                  <Text variant="bodyStrong" color="accentInk" style={{ width: 52, fontVariant: ['tabular-nums'] }}>{a.time}</Text>
                  <Text variant="bodyStrong" style={{ flex: 1 }}>{a.title}</Text>
                  {a.description ? <View style={{ transform: [{ rotate: isOpen ? '-90deg' : '90deg' }] }}><Chevron color={c.muted} /></View> : null}
                </Pressable>
                {isOpen && a.description ? <Text color="ink2" style={{ paddingLeft: space[4] + 52 + space[3], paddingRight: space[4], paddingBottom: space[4] }}>{a.description}</Text> : null}
              </View>
            );
          })}
        </Card>

        <Text variant="h2" accessibilityRole="header" style={{ marginTop: space[3] }}>Dlaczego Budmat?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
          {budmatFacts.map((f) => (
            <View key={f.value} style={[styles.fact, { borderColor: c.line, backgroundColor: c.surface }]}>
              <Text style={{ fontSize: 24, lineHeight: 28, fontWeight: '900' }}>{f.value}</Text>
              <Text variant="small" color="muted">{f.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.navy, padding: space[5], gap: space[3] },
  cell: { flex: 1, backgroundColor: brand.glass, borderColor: brand.glassLine, borderWidth: 1, borderRadius: 14, paddingVertical: space[3], alignItems: 'center', gap: 2 },
  num: { color: brand.onNavy, fontSize: 30, lineHeight: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56, paddingHorizontal: space[4], paddingVertical: space[3] },
  fact: { flexBasis: '47%', flexGrow: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: space[4], gap: 2 },
});
