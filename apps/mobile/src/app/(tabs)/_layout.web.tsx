import { Tabs } from 'expo-router';
import { Image, type ColorValue } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

/** W przeglądarce (podgląd i makieta) zakładki są na dole jak w telefonie; NativeTabs rysuje je na webie u góry. */
const icons = {
  index: require('@/assets/images/tabs/home.png'),
  program: require('@/assets/images/tabs/program.png'),
  community: require('@/assets/images/tabs/community.png'),
  profile: require('@/assets/images/tabs/profile.png'),
};

export default function TabsLayout() {
  const { c } = useTheme();
  const icon = (src: number) => ({ color }: { color: ColorValue }) => <Image source={src} style={{ width: 24, height: 24, tintColor: color }} />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line, height: 64, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Start', tabBarIcon: icon(icons.index) }} />
      <Tabs.Screen name="program" options={{ title: 'Program', tabBarIcon: icon(icons.program) }} />
      <Tabs.Screen name="community" options={{ title: 'Społeczność', tabBarIcon: icon(icons.community) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon(icons.profile) }} />
    </Tabs>
  );
}
