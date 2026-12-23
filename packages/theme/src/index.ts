/**
 * Budmat razem więcej: wspólne tokeny wyglądu dla aplikacji mobilnej i webowej.
 * Wartości przeniesione 1:1 z prototypu (motyw jasny i ciemny).
 * Komponenty używają wyłącznie tych nazw, nigdy kodów kolorów wpisanych na sztywno.
 */

export type ThemeName = 'light' | 'dark';
export type ThemePreference = ThemeName | 'system';

export const palette = {
  red: '#B3141F',
  redDark: '#8A0D16',
  navy: '#1B2142',
  white: '#FFFFFF',
} as const;

/** Stałe barwy powierzchni granatowych (karta programu, hero konferencji, logowanie): identyczne w obu motywach. Granat z budmat.com. */
export const brand = {
  navy: '#17243D',
  navyCard: '#1B2142',
  onNavy: '#FFFFFF',
  onNavyMuted: '#C9CEDD',
  onNavySoft: '#AEB4CC',
  onNavyAccent: '#FF9AA2',
  glass: 'rgba(255,255,255,0.08)',
  glassLine: 'rgba(255,255,255,0.14)',
  shadow: '#05071A',
} as const;

export const colors = {
  light: {
    page: '#E6E9F1',
    bg: '#F4F5F9',
    surface: '#FFFFFF',
    fill: '#E3E6EF',
    fill2: '#D5D9E5',
    line: '#E3E6EF',
    line2: '#C9CEDD',
    line3: '#8A90A8',
    ink: '#1B2142',
    ink2: '#3F4663',
    muted: '#5A6078',
    muted2: '#8A90A8',
    link: '#1F5FA8',
    accent: '#B3141F',
    accentInk: '#B3141F',
    onAccent: '#FFFFFF',
    navy: '#1B2142',
    headerFrom: '#CBD5E4',
    headerTo: '#E8EDF4',
    warnBg: '#FFF3C4',
    warnInk: '#6B5400',
    okBg: '#E3F3E9',
    okInk: '#1B6B3A',
    infoBg: '#E1ECF9',
    infoInk: '#1F4F8F',
    badBg: '#FBE9EB',
    badInk: '#8A0F23',
  },
  dark: {
    page: '#06080F',
    bg: '#0E1122',
    surface: '#171B33',
    fill: '#232846',
    fill2: '#2E3458',
    line: '#2A3050',
    line2: '#3A4168',
    line3: '#5D6590',
    ink: '#ECEEF6',
    ink2: '#C3C8DA',
    muted: '#9AA1BC',
    muted2: '#7C83A0',
    link: '#86B7F2',
    accent: '#B3141F',
    accentInk: '#FF6B76',
    onAccent: '#FFFFFF',
    navy: '#3B4580',
    headerFrom: '#1D2346',
    headerTo: '#141832',
    warnBg: '#3A3112',
    warnInk: '#F3D36B',
    okBg: '#13301F',
    okInk: '#72D59E',
    infoBg: '#14294A',
    infoInk: '#8DBDF5',
    badBg: '#3A1519',
    badInk: '#FF8A94',
  },
} as const satisfies Record<ThemeName, Record<string, string>>;

export type ColorToken = keyof (typeof colors)['light'];
export type Colors = Record<ColorToken, string>;

/** Odstępy w siatce co 4 px. */
export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 } as const;

/** Promienie: mobile zaokrąglone, web ze ściętymi narożnikami (patrz chamfer). */
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Ścięcie narożników z identyfikacji Budmat (karty i przyciski na webie). */
export const chamfer = { card: 18, button: 16 } as const;

export const font = {
  family: 'Roboto',
  size: { xs: 12, sm: 13, md: 15, lg: 17, xl: 20, h3: 22, h2: 28, h1: 34, display: 72 },
  weight: { regular: '400', medium: '500', bold: '700', black: '900' },
} as const;

/** Minimalny obszar dotyku (Apple HIG 44 pt, Material 48 dp). */
export const minTouch = 48;

export function resolveTheme(pref: ThemePreference, system: ThemeName | null | undefined): ThemeName {
  if (pref === 'system') return system === 'dark' ? 'dark' : 'light';
  return pref;
}

/** Zmienne CSS dla webu: `--bm-ink` itd. */
export function cssVariables(name: ThemeName): string {
  const c = colors[name];
  return Object.entries(c)
    .map(([k, v]) => `--bm-${k.replace(/[A-Z0-9]/g, (m) => '-' + m.toLowerCase())}:${v}`)
    .join(';');
}

export const roles = ['admin', 'moderator', 'dyrektor', 'wykonawca', 'pracownik', 'dystrybutor', 'klient'] as const;
export type Role = (typeof roles)[number];

export const roleLabel: Record<Role, string> = {
  admin: 'Administrator',
  moderator: 'Moderator',
  dyrektor: 'Dyrektor',
  wykonawca: 'Wykonawca',
  pracownik: 'Pracownik',
  dystrybutor: 'Dystrybutor',
  klient: 'Inwestor',
};
