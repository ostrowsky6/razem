import { brand, font, minTouch, radius, space, type ColorToken } from '@budmat/theme';
import { router, useNavigation, type Href } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, Image, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text as RNText, TextInput, View,
  type PressableProps, type TextInputProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Icon, type IconName } from './icons';
export { Icon, type IconName } from './icons';

import { useTheme } from '@/theme/ThemeProvider';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodyStrong' | 'small' | 'label';
const variants: Record<Variant, TextStyle> = {
  display: { fontSize: 34, fontWeight: '900', lineHeight: 38, letterSpacing: -0.8 },
  h1: { fontSize: font.size.h1 - 6, fontWeight: '800', lineHeight: 34 },
  h2: { fontSize: font.size.h3, fontWeight: '800', lineHeight: 28 },
  h3: { fontSize: font.size.lg + 1, fontWeight: '800', lineHeight: 24 },
  body: { fontSize: font.size.md, lineHeight: 22 },
  bodyStrong: { fontSize: font.size.md, lineHeight: 22, fontWeight: '700' },
  small: { fontSize: font.size.sm, lineHeight: 18 },
  label: { fontSize: font.size.xs, lineHeight: 16, fontWeight: '700' },
};

export function Text({ variant = 'body', color = 'ink', style, ...rest }: TextProps & { variant?: Variant; color?: ColorToken }) {
  const { c } = useTheme();
  return <RNText {...rest} style={[variants[variant], { color: c[color] }, style]} />;
}

/** Ekran z przewijaniem, bezpiecznymi marginesami i tłem motywu. */
export function Screen({ children, scroll = true, padded = true, edges = ['top'], onRefresh }: {
  children: ReactNode; scroll?: boolean; padded?: boolean; edges?: ('top' | 'bottom')[];
  /** Odświeżanie przeciągnięciem w dół. Funkcja zwraca Promise, a kręciołek znika po jej zakończeniu. */
  onRefresh?: () => Promise<unknown> | void;
}) {
  const { c } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try { await onRefresh(); } finally { setRefreshing(false); }
  }, [onRefresh]);
  const inner = <View style={[padded && styles.padded, { gap: space[3] }]}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: space[8] }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.accent} colors={[c.accent]} /> : undefined}>
          {inner}
        </ScrollView>
      ) : inner}
    </SafeAreaView>
  );
}

/** Lekka wibracja przy wyborze (iOS i Android). Bez efektu na webie. */
export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

/** Szkielet ładowania: kształt treści zamiast napisu „Wczytywanie…”. */
export function Loading({ rows = 3, label = 'Wczytywanie' }: { rows?: number; label?: string }) {
  const { c } = useTheme();
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [pulse]);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={{ gap: space[3] }}>
      {Array.from({ length: rows }, (_, i) => (
        <Animated.View key={i} style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, opacity: pulse, gap: space[2] }]}>
          <View style={{ height: 12, width: '40%', borderRadius: 6, backgroundColor: c.fill2 }} />
          <View style={{ height: 16, width: '85%', borderRadius: 8, backgroundColor: c.fill2 }} />
          <View style={{ height: 16, width: '60%', borderRadius: 8, backgroundColor: c.fill2 }} />
        </Animated.View>
      ))}
    </View>
  );
}

/** Błąd z jasnym wyjściem: co się stało i przycisk „Spróbuj ponownie”. */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ gap: space[2] }}>
      <Notice tone="bad" title="Nie udało się wczytać">{message}</Notice>
      {onRetry ? <Button title="Spróbuj ponownie" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

/** Pusty stan z podpowiedzią, co zrobić dalej. */
export function Empty({ title, text, action }: { title: string; text?: string; action?: { title: string; onPress: () => void } }) {
  const { c } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line, alignItems: 'flex-start', gap: space[2] }]}>
      <Text variant="bodyStrong">{title}</Text>
      {text ? <Text color="muted">{text}</Text> : null}
      {action ? <View style={{ alignSelf: 'stretch', marginTop: space[1] }}><Button title={action.title} variant="secondary" onPress={action.onPress} /></View> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, ...rest }: Omit<PressableProps, 'children'> & { title: string; variant?: 'primary' | 'secondary' | 'danger' | 'onDark'; loading?: boolean }) {
  const { c } = useTheme();
  // onDark: na stałym granatowym tle (karta punktów, hero) — biały obrys i tekst w obu motywach.
  const bg = variant === 'primary' ? c.accent : 'transparent';
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.accentInk : variant === 'onDark' ? brand.onNavy : c.ink;
  const border = variant === 'secondary' ? c.ink : variant === 'danger' ? c.accentInk : variant === 'onDark' ? brand.onNavy : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}
      {...rest}>
      {loading ? <ActivityIndicator color={fg} /> : <RNText style={[styles.buttonText, { color: fg }]}>{title}</RNText>}
    </Pressable>
  );
}

export function ListRow({ title, subtitle, href, onPress, badge, danger }: { title: string; subtitle?: string; href?: Href; onPress?: () => void; badge?: string | number; danger?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress ?? (href ? () => router.push(href) : undefined)}
      style={({ pressed }) => [styles.row, { borderBottomColor: c.line, backgroundColor: pressed ? c.fill : 'transparent' }]}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={danger ? 'accentInk' : 'ink'}>{title}</Text>
        {subtitle ? <Text variant="small" color="muted">{subtitle}</Text> : null}
      </View>
      {badge != null ? <Badge tone="accent" text={String(badge)} /> : null}
      <Chevron color={c.muted} />
    </Pressable>
  );
}

const tones = {
  ok: ['okBg', 'okInk'], warn: ['warnBg', 'warnInk'], info: ['infoBg', 'infoInk'], bad: ['badBg', 'badInk'], accent: ['accent', 'onAccent'],
} as const;

export function Badge({ text, tone = 'info' }: { text: string; tone?: keyof typeof tones }) {
  const { c } = useTheme();
  const [bg, fg] = tones[tone];
  return <RNText style={[styles.badge, { backgroundColor: c[bg], color: c[fg] }]}>{text}</RNText>;
}

/** Przełącznik segmentowy, np. motyw Jasny / Ciemny / Systemowy. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.seg, { backgroundColor: c.fill2 }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { if (!on) { tap(); onChange(o.value); } }} style={[styles.segItem, on && { backgroundColor: c.navy }]}>
            <RNText style={{ fontSize: 14, fontWeight: '700', color: on ? brand.onNavy : c.ink2 }}>{o.label}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Spokojny przycisk powrotu nad tytułem, jak w prototypie. */
export function BackHeader({ title, fallback = '/' }: { title: string; fallback?: Href }) {
  const { c } = useTheme();
  const navigation = useNavigation();
  return (
    <View style={{ gap: space[1] }}>
      <Pressable
          accessibilityRole="button"
          accessibilityLabel="Wróć"
          hitSlop={8}
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : router.replace(fallback))}
          style={styles.back}>
          <Chevron color={c.ink2} left />
          <Text color="ink2">Wróć</Text>
      </Pressable>
      <Text variant="h1" accessibilityRole="header">{title}</Text>
    </View>
  );
}

/** Pole formularza z etykietą, podpowiedzią i błędem (czytanym przez czytnik ekranu). */
export function TextField({ label, error, hint, style, ...rest }: TextInputProps & { label: string; error?: string | null; hint?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="small" color="ink2" style={{ fontWeight: '500' }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        {...(rest.keyboardType === 'email-address' || rest.secureTextEntry ? { autoCorrect: false, spellCheck: false, autoCapitalize: 'none' as const } : null)}
        accessibilityHint={hint}
        placeholderTextColor={c.muted2}
        style={[styles.input, rest.editable === false ? { borderColor: c.line, color: c.ink2, backgroundColor: c.fill } : { borderColor: error ? c.badInk : c.line3, color: c.ink, backgroundColor: c.surface }, style]}
        {...rest}
      />
      {error ? <Text variant="small" color="badInk" accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text variant="small" color="muted">{hint}</Text> : null}
    </View>
  );
}

export function Checkbox({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; error?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} hitSlop={6} style={styles.check}>
        <View style={[styles.box, { borderColor: error ? c.badInk : checked ? c.accent : c.line3, backgroundColor: checked ? c.accent : c.surface }]}>
          {checked ? (
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={brand.onNavy} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12l5 5 9-10" /></Svg>
          ) : null}
        </View>
        <View style={{ flex: 1 }}>{children}</View>
      </Pressable>
      {error ? <Text variant="small" color="badInk" accessibilityLiveRegion="polite">{error}</Text> : null}
    </View>
  );
}

/** Ramka z informacją: ok / warn / info / bad. */
export function Notice({ tone = 'info', title, children }: { tone?: 'ok' | 'warn' | 'info' | 'bad'; title?: string; children?: ReactNode }) {
  const { c } = useTheme();
  const [bg, fg] = tones[tone];
  return (
    <View accessibilityRole="summary" style={{ backgroundColor: c[bg], borderRadius: radius.md, padding: space[3], gap: 2 }}>
      {title ? <Text variant="bodyStrong" color={fg}>{title}</Text> : null}
      {typeof children === 'string' ? <Text variant="small" color={fg}>{children}</Text> : children}
    </View>
  );
}

export function Logo() {
  const { name } = useTheme();
  return (
    <Image
      accessibilityLabel="Budmat"
      source={name === 'dark' ? require('@/assets/images/logo-dark.png') : require('@/assets/images/logo.png')}
      style={{ width: 150, height: 22 }}
      resizeMode="contain"
    />
  );
}

/** Szybka akcja na ekranie Start (jak w InPost): ikona w jasnym polu + krótka etykieta. */
export function QuickAction({ icon, label, href, badge }: { icon: IconName; label: string; href: Href; badge?: number }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      onPress={() => { tap(); router.push(href); }}
      style={({ pressed }) => [styles.qa, { opacity: pressed ? 0.7 : 1 }]}>
      <View style={[styles.qaIcon, { backgroundColor: c.surface, borderColor: c.line }]}>
        <Icon name={icon} color={c.ink} size={26} />
        {badge ? <View style={[styles.qaBadge, { backgroundColor: c.accent, borderColor: c.bg }]}><RNText style={{ color: c.onAccent, fontSize: 11, fontWeight: '800' }}>{badge}</RNText></View> : null}
      </View>
      <Text variant="small" style={{ textAlign: 'center', fontWeight: '600' }} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

/** Wiersz sprawy: ikona, tytuł, stan po prawej; do list „Twoje sprawy” i panelu. */
export function TaskRow({ icon, title, detail, status, tone = 'info', href, onPress, last }: {
  icon: IconName; title: string; detail?: string; status?: string; tone?: keyof typeof tones; href?: Href; onPress?: () => void; last?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, detail, status].filter(Boolean).join('. ')}
      onPress={onPress ?? (href ? () => router.push(href) : undefined)}
      style={({ pressed }) => [styles.task, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }, { backgroundColor: pressed ? c.fill : 'transparent' }]}>
      <View style={[styles.taskIcon, { backgroundColor: c.fill }]}><Icon name={icon} color={c.ink} size={22} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>{title}</Text>
        {detail ? <Text variant="small" color="muted" numberOfLines={2}>{detail}</Text> : null}
      </View>
      {status ? <Badge tone={tone} text={status} /> : <Chevron color={c.muted} />}
    </Pressable>
  );
}

/** Górny pasek z logo Budmat: na każdej zakładce w tym samym miejscu. */
export function AppHeader({ right }: { right?: ReactNode }) {
  return (
    <View style={styles.appHeader} accessibilityRole="header">
      <Logo />
      {right ? <View style={{ flexDirection: 'row', gap: space[2] }}>{right}</View> : null}
    </View>
  );
}

export function Chevron({ color, left }: { color: string; left?: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: space[4], paddingTop: space[3] },
  qa: { flex: 1, alignItems: 'center', gap: space[2], minHeight: 48 },
  qaIcon: { width: 60, height: 60, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  qaBadge: { position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  task: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 64, paddingVertical: space[3], paddingHorizontal: space[4] },
  taskIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  appHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space[4], gap: space[2] },
  button: { minHeight: minTouch + 4, borderRadius: radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[5] },
  buttonText: { fontSize: 16, fontWeight: '700' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[3], borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space[2] },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  seg: { flexDirection: 'row', gap: 2, padding: 2, borderRadius: radius.md },
  segItem: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 16 },
  check: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start', minHeight: 48, paddingVertical: 4 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: minTouch - 8, alignSelf: 'flex-start', marginLeft: -6 },
});
