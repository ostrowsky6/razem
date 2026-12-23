import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Ikony aplikacji: jedna siatka 24 px, linia 1.8, zaokrąglone końce. Rysowane, bez emoji i glifów. */
export type IconName =
  | 'truck' | 'shield' | 'alert' | 'pin' | 'chat' | 'calendar' | 'qr' | 'gift' | 'users' | 'doc' | 'key' | 'flag' | 'building' | 'coins';

const paths: Record<IconName, (c: string) => React.ReactNode> = {
  truck: () => <><Path d="M3 6.5h11v9H3z" /><Path d="M14 9.5h3.6l3.4 3.4v2.6h-7" /><Circle cx="7" cy="17.5" r="1.8" /><Circle cx="17" cy="17.5" r="1.8" /></>,
  shield: () => <><Path d="M12 3.2 19 6v5.6c0 4.4-3 7.7-7 9.2-4-1.5-7-4.8-7-9.2V6z" /><Path d="m8.8 12 2.2 2.2 4.3-4.4" /></>,
  alert: () => <><Path d="M4 7.5 12 3.5l8 4v9l-8 4-8-4z" /><Path d="M12 9v4" /><Path d="M12 16.2v.1" /></>,
  pin: () => <><Path d="M12 21s6.5-5.8 6.5-11a6.5 6.5 0 1 0-13 0c0 5.2 6.5 11 6.5 11z" /><Circle cx="12" cy="10" r="2.3" /></>,
  chat: () => <><Path d="M4.5 5.5h15v10h-8.2L7 19v-3.5H4.5z" /><Path d="M8.5 9.5h7M8.5 12h4.5" /></>,
  calendar: () => <><Rect x="3.8" y="5.2" width="16.4" height="15" rx="2" /><Path d="M3.8 9.6h16.4M8.2 3.4v3.6M15.8 3.4v3.6" /></>,
  qr: () => <><Rect x="4" y="4" width="6" height="6" rx="1" /><Rect x="14" y="4" width="6" height="6" rx="1" /><Rect x="4" y="14" width="6" height="6" rx="1" /><Path d="M14 14h2.5v2.5M20 14v.1M14 20h.1M17 17.5V20h3v-3" /></>,
  gift: () => <><Rect x="4" y="9" width="16" height="11" rx="1.5" /><Path d="M3 9h18M12 9v11M12 9c-1.6-3.4-5.2-3.6-5.2-1.4C6.8 9 9.5 9 12 9zm0 0c1.6-3.4 5.2-3.6 5.2-1.4 0 1.4-2.7 1.4-5.2 1.4z" /></>,
  users: () => <><Circle cx="9" cy="8.5" r="3.2" /><Path d="M3.2 19.5c.6-3.3 2.9-5.2 5.8-5.2s5.2 1.9 5.8 5.2" /><Path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.4 14.6c1.8.6 3 2.3 3.4 4.9" /></>,
  doc: () => <><Path d="M6 3.5h8l4 4v13H6z" /><Path d="M14 3.5v4h4M9 12.5h6M9 16h6" /></>,
  key: () => <><Circle cx="8" cy="15" r="4" /><Path d="m10.9 12.1 8.6-8.6M16.5 6.5l2.5 2.5M14.3 8.7l2 2" /></>,
  flag: () => <><Path d="M5.5 21V4" /><Path d="M5.5 4.5h11.5l-2.2 4 2.2 4H5.5" /></>,
  building: () => <><Path d="M4 20.5h16M6 20.5V6l6-2.5V20.5M12 9h6v11.5" /><Path d="M8.5 9v.1M8.5 12.5v.1M8.5 16v.1M15 12.5v.1M15 16v.1" /></>,
  coins: () => <><Circle cx="9" cy="9" r="5" /><Path d="M14.6 5.7A5 5 0 1 1 9.7 14" /><Path d="M9 7v4" /></>,
};

export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {paths[name](color)}
    </Svg>
  );
}
