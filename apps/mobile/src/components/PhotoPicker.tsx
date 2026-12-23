import { space } from '@budmat/theme';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { Button, Notice, Text } from '@/ui';

export type PickedPhoto = { uri: string; mimeType?: string | null };

const options: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.6,
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

/** Zdjęcia z galerii lub aparatu, z podglądem i usuwaniem. */
export function PhotoPicker({ photos, onChange, max = 3, cameraLabel = 'Zrób zdjęcie' }: { photos: PickedPhoto[]; onChange: (p: PickedPhoto[]) => void; max?: number; cameraLabel?: string }) {
  const [error, setError] = useState<string | null>(null);

  async function library() {
    const r = await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: max > 1, selectionLimit: max - photos.length });
    if (!r.canceled) onChange([...photos, ...r.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType }))].slice(0, max));
  }
  async function camera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setError('Bez dostępu do aparatu możesz dodać zdjęcie z galerii.');
    const r = await ImagePicker.launchCameraAsync(options);
    if (!r.canceled) onChange([...photos, { uri: r.assets[0].uri, mimeType: r.assets[0].mimeType }].slice(0, max));
  }

  return (
    <View style={{ gap: space[2] }}>
      {photos.length ? (
        <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
          {photos.map((p, i) => (
            <Pressable key={p.uri} accessibilityRole="button" accessibilityLabel={`Usuń zdjęcie ${i + 1}`} onPress={() => onChange(photos.filter((_, j) => j !== i))}>
              <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: 10 }} />
              <Text variant="small" color="badInk" style={{ textAlign: 'center' }}>Usuń</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {photos.length < max ? (
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}><Button title={cameraLabel} variant="secondary" onPress={camera} /></View>
          <View style={{ flex: 1 }}><Button title="Z galerii" variant="secondary" onPress={library} /></View>
        </View>
      ) : null}
      {error ? <Notice tone="info">{error}</Notice> : null}
    </View>
  );
}
