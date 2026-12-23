import { font, minTouch, radius, space, type ColorToken } from '@budmat/theme';
import { router, useNavigation, type Href } from 'expo-router';
import { type ReactNode } from 'react';
import {
  ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text as RNText, View,
  type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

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
export function Screen({ children, scroll = true, padded = true, edges = ['top'] }: { children: ReactNode; scroll?: boolean; padded?: boolean; edges?: ('top' | 'bottom')[] }) {
  const { c } = useTheme();
  const inner = <View style={[padded && styles.padded, { gap: space[3] }]}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? <ScrollView contentContainerStyle={{ paddingBottom: space[8] }} keyboardShouldPersistTaps="handled">{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, ...rest }: Omit<PressableProps, 'children'> & { title: string; variant?: 'primary' | 'secondary' | 'danger'; loading?: boolean }) {
  const { c } = useTheme();
  const bg = variant === 'primary' ? c.accent : 'transparent';
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.accentInk : c.ink;
  const border = variant === 'secondary' ? c.ink : variant === 'danger' ? c.accentInk : 'transparent';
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
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(o.value)} style={[styles.segItem, on && { backgroundColor: c.navy }]}>
            <RNText style={{ fontSize: 14, fontWeight: '700', color: on ? '#FFFFFF' : c.ink2 }}>{o.label}</RNText>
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

export function Chevron({ color, left }: { color: string; left?: boolean }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: space[4], paddingTop: space[3] },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space[4], gap: space[2] },
  button: { minHeight: minTouch + 4, borderRadius: radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space[5] },
  buttonText: { fontSize: 16, fontWeight: '700' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[3], borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space[2] },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: radius.md },
  segItem: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: minTouch - 8, alignSelf: 'flex-start', marginLeft: -6 },
});
