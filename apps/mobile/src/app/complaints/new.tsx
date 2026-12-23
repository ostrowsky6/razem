import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { PhotoPicker, type PickedPhoto } from '@/components/PhotoPicker';
import { createComplaint } from '@/data/loyalty';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

export default function NewComplaintScreen() {
  const { orderId, number } = useLocalSearchParams<{ orderId?: string; number?: string }>();
  const { profile } = useAuth();
  const [product, setProduct] = useState('');
  const [doc, setDoc] = useState(number ?? '');
  const [desc, setDesc] = useState('');
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!profile) return router.replace('/login');
    setBusy(true);
    const r = await createComplaint({ product, documentNo: doc, description: desc, orderId: orderId ?? null }, photos, profile.id);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.replace('/complaints');
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Zgłoś reklamację" fallback="/complaints" />
      <Text color="ink2">Opisz, co się stało, i dodaj zdjęcia uszkodzenia. Odpowiemy w aplikacji.</Text>
      <TextField label="Produkt" value={product} onChangeText={setProduct} placeholder="Np. rynna 125 mm, blachodachówka" />
      <TextField label="Numer faktury lub zamówienia" value={doc} onChangeText={setDoc} autoCapitalize="characters" hint="Opcjonalnie, przyspiesza rozpatrzenie." />
      <TextField label="Opis problemu" value={desc} onChangeText={setDesc} multiline maxLength={4000} placeholder="Co jest nie tak i kiedy to zauważyłeś?" />
      <PhotoPicker photos={photos} onChange={setPhotos} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <Button title="Wyślij reklamację" onPress={submit} loading={busy} />
    </Screen>
  );
}
