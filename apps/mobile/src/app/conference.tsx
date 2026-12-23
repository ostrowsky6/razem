import { budmatFacts, countdown, plural } from '@budmat/core';
import { space } from '@budmat/theme';
import { useEffect, useState } from 'react';
import { LayoutAnimation, Linking, Platform, Pressable, StyleSheet, UIManager, View } from 'react-native';

import { useEvent } from '@/data/useEvent';
import { useTheme } from '@/theme/ThemeProvider';
import { BackHeader, Button, Card, Chevron, Screen, Text } from '@/ui';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

/** Ile zostało do startu: odświeżane co sekundę, tylko gdy ekran jest otwarty. */
function useCountdown(startsAt: string | null) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return countdown(startsAt, now);
}

export default function ConferenceScreen() {
  const { c } = useTheme();
  const e = useEvent();
  const left = useCountdown(e.startsAt);
  const [open, setOpen] = useState<number | null>(null);
  const toggle = (i: number) => { LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeOut', 'opacity')); setOpen(open === i ? null : i); };
  const cells = left ? [
    { n: left.days, l: plural(left.days, 'dzień', 'dni', 'dni') },
    { n: left.hours, l: plural(left.hours, 'godzina', 'godziny', 'godzin') },
    { n: left.minutes, l: 'min' },
    { n: left.seconds, l: 's' },
  ] : [];

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: space[4] }}><BackHeader title="Konferencja" fallback="/" /></View>

      {/* Stałe granatowe tło (wyjątek od tokenów, jak hero na webie). */}
      <View style={styles.hero}>
        <View style={{ gap: 0 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 40, lineHeight: 44, fontWeight: '300' }}>Razem</Text>
          <Text accessibilityRole="header" style={{ color: '#FFFFFF', fontSize: 40, lineHeight: 44, fontWeight: '900' }}>więcej.</Text>
        </View>
        <Text style={{ color: '#D5D9E8' }}>Konferencja Budmat 2027 · {e.date} · {e.venue}</Text>

        {left ? (
          <View accessible accessibilityLabel={`Do konferencji zostało ${cells.map((x) => `${x.n} ${x.l}`).join(', ')}`} style={{ gap: space[2], marginTop: space[2] }}>
            <Text variant="small" style={{ color: '#AEB4CC' }}>Do rozpoczęcia zostało</Text>
            <View style={{ flexDirection: 'row', gap: space[2] }}>
              {cells.map((x) => (
                <View key={x.l} style={styles.cell}>
                  <Text style={styles.num}>{String(x.n).padStart(x.l === 'min' || x.l === 's' ? 2 : 1, '0')}</Text>
                  <Text variant="small" style={{ color: '#C9CEDD' }}>{x.l}</Text>
                </View>
              ))}
            </View>
            <Text variant="small" style={{ color: '#AEB4CC' }}>Start: 28 stycznia 2027, godz. 15:00</Text>
          </View>
        ) : e.startsAt ? <Text variant="bodyStrong" style={{ color: '#FFFFFF' }}>Konferencja trwa. Do zobaczenia w Serocku!</Text> : null}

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
                  disabled={!a.description} onPress={() => toggle(i)}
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
  hero: { backgroundColor: '#17243D', padding: space[5], gap: space[3] },
  cell: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderRadius: 14, paddingVertical: space[3], alignItems: 'center', gap: 2 },
  num: { color: '#FFFFFF', fontSize: 30, lineHeight: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 56, paddingHorizontal: space[4], paddingVertical: space[3] },
  fact: { flexBasis: '47%', flexGrow: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: space[4], gap: 2 },
});
