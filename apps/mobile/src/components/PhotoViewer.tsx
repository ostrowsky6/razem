import { space } from '@budmat/theme';
import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/ui';

/** Zdjęcia na pełny ekran: przesuwanie między zdjęciami, powiększanie (iOS: dwa palce), zamknięcie przyciskiem lub gestem wstecz. */
export function PhotoViewer({ urls, index, onClose }: { urls: string[]; index: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(index ?? 0);
  if (index === null) return null;
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.bg}>
        <FlatList
          data={urls}
          horizontal
          pagingEnabled
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          keyExtractor={(u) => u}
          renderItem={({ item, index: i }) => (
            <ScrollView style={{ width, height }} contentContainerStyle={{ width, height }} maximumZoomScale={4} minimumZoomScale={1} centerContent
              showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
              <Image source={{ uri: item }} style={{ width, height }} contentFit="contain" cachePolicy="memory-disk" accessibilityLabel={`Zdjęcie ${i + 1} z ${urls.length}`} />
            </ScrollView>
          )}
        />
        <SafeAreaView edges={['top']} style={styles.bar} pointerEvents="box-none">
          {urls.length > 1 ? <Text variant="bodyStrong" style={{ color: '#FFFFFF' }}>{page + 1} / {urls.length}</Text> : <View />}
          <Pressable accessibilityRole="button" accessibilityLabel="Zamknij zdjęcie" onPress={onClose} hitSlop={8} style={styles.close}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round"><Path d="M6 6l12 12M18 6 6 18" /></Svg>
          </Pressable>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000000' },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space[4], paddingTop: space[2] },
  close: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
});
