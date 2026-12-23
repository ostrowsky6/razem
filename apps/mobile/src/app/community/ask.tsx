import { space } from '@budmat/theme';
import * as ImagePicker from 'expo-image-picker';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { askQuestion, type Photo } from '@/data/community';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';
import { useTheme } from '@/theme/ThemeProvider';

const MAX_PHOTOS = 3;
const pickerOptions: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.6,
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

export default function AskScreen() {
  const { profile } = useAuth();
  const { c } = useTheme();
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addFromLibrary() {
    const r = await ImagePicker.launchImageLibraryAsync({ ...pickerOptions, allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS - photos.length });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileSize: a.fileSize }))].slice(0, MAX_PHOTOS));
  }

  async function addFromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setError('Bez dostępu do aparatu możesz dodać zdjęcie z galerii.');
    const r = await ImagePicker.launchCameraAsync(pickerOptions);
    if (!r.canceled) setPhotos((p) => [...p, { uri: r.assets[0].uri, mimeType: r.assets[0].mimeType, fileSize: r.assets[0].fileSize }].slice(0, MAX_PHOTOS));
  }

  async function submit() {
    if (!profile) return router.replace('/login');
    setBusy(true);
    const r = await askQuestion(body, photos, profile);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.replace(`/community/${r.data}`);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Zadaj pytanie" fallback="/community" />
      <Text color="ink2">Opisz, co robisz i na jakim materiale. Wykonawcy odpowiedzą konkretniej, gdy dodasz zdjęcie.</Text>
      <TextField
        label="Twoje pytanie"
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={4000}
        placeholder="Np. Jak uszczelnić obróbkę komina na blachodachówce?"
        style={{ minHeight: 140, textAlignVertical: 'top', paddingTop: 12, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, fontSize: 16, color: c.ink, borderColor: c.line3, backgroundColor: c.surface }}
      />
      <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
        {photos.map((p, i) => (
          <Pressable key={p.uri} accessibilityRole="button" accessibilityLabel={`Usuń zdjęcie ${i + 1}`} onPress={() => setPhotos((x) => x.filter((_, j) => j !== i))}>
            <Image source={{ uri: p.uri }} style={{ width: 96, height: 96, borderRadius: 10 }} />
            <Text variant="small" color="badInk" style={{ textAlign: 'center' }}>Usuń</Text>
          </Pressable>
        ))}
      </View>
      {photos.length < MAX_PHOTOS ? (
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <View style={{ flex: 1 }}><Button title="Z galerii" variant="secondary" onPress={addFromLibrary} /></View>
          <View style={{ flex: 1 }}><Button title="Zrób zdjęcie" variant="secondary" onPress={addFromCamera} /></View>
        </View>
      ) : null}
      <Text variant="small" color="muted">
        Wpis zobaczą inni zalogowani użytkownicy razem z Twoim imieniem i nazwiskiem. Publikując, akceptujesz{' '}
        <Link href="/legal/zasady"><Text variant="small" color="link" style={{ textDecorationLine: 'underline' }}>zasady społeczności</Text></Link>.
      </Text>
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button title="Opublikuj pytanie" onPress={submit} loading={busy} />
    </Screen>
  );
}
