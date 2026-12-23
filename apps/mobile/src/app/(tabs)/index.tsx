import { space } from '@budmat/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { View } from 'react-native';

import { demoEvent } from '@/data/demo';
import { Button, Card, Logo, Screen, Text } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

export default function ConferenceScreen() {
  const { c } = useTheme();
  return (
    <Screen padded={false}>
      <View style={{ paddingHorizontal: space[4], paddingVertical: space[2] }}>
        <Logo />
      </View>
      <LinearGradient colors={['#0F132B', '#1B2142', '#262C58']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space[5], gap: space[3] }}>
        <Text variant="label" style={{ color: '#FFFFFF', backgroundColor: c.accent, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4 }}>
          Nadchodzące wydarzenie
        </Text>
        <Text variant="display" accessibilityRole="header" style={{ color: '#FFFFFF' }}>
          Konferencja Budmat <Text variant="display" style={{ color: '#FF8A94' }}>razem więcej</Text>
        </Text>
        <Text style={{ color: '#D5D9E8' }}>{demoEvent.date} · {demoEvent.venue}</Text>
        <Button title="Zapisz się na konferencję" onPress={() => router.push('/program')} />
      </LinearGradient>
      <View style={{ paddingHorizontal: space[4], gap: space[3] }}>
        <Text variant="h2" accessibilityRole="header">Agenda</Text>
        <Card style={{ paddingVertical: space[1] }}>
          {demoEvent.agenda.map((a, i) => (
            <View key={a.time} style={{ flexDirection: 'row', gap: space[4], minHeight: 44, alignItems: 'center', borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <Text variant="bodyStrong" color="accentInk" style={{ width: 52 }}>{a.time}</Text>
              <Text style={{ flex: 1 }}>{a.title}</Text>
            </View>
          ))}
        </Card>
      </View>
    </Screen>
  );
}
