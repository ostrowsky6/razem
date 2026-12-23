import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/auth/AuthProvider';
import { PhotoPicker, type PickedPhoto } from '@/components/PhotoPicker';
import { submitWarranty } from '@/data/loyalty';
import { BackHeader, Button, Notice, Screen, Text, TextField } from '@/ui';

export default function NewWarrantyScreen() {
  const { profile } = useAuth();
  const [product, setProduct] = useState('');
  const [doc, setDoc] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!profile) return router.replace('/login');
    if (!photos.length) return setError('Dodaj zdjęcie faktury: na jej podstawie Budmat potwierdzi gwarancję.');
    setBusy(true);
    const r = await submitWarranty({ product, documentNo: doc, purchaseDate: date }, photos[0], profile);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setDone(true);
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Zgłoś gwarancję" fallback="/program" />
      {done ? (
        <>
          <Notice tone="ok" title="Gwarancja zgłoszona">Budmat sprawdzi fakturę. Status zobaczysz w zakładce Program.</Notice>
          <Button title="Przejdź do programu" onPress={() => router.replace('/program')} />
        </>
      ) : (
        <>
          <Text color="ink2">Zrób zdjęcie faktury lub paragonu z Budmat i wpisz produkt. Gwarancja pojawi się w aplikacji po weryfikacji.</Text>
          <PhotoPicker photos={photos} onChange={setPhotos} max={1} cameraLabel="Zdjęcie faktury" />
          <TextField label="Produkt" value={product} onChangeText={setProduct} placeholder="Np. blachodachówka modułowa" />
          <TextField label="Numer faktury lub paragonu" value={doc} onChangeText={setDoc} autoCapitalize="characters" placeholder="FV/12/2026/123" />
          <TextField label="Data zakupu" value={date} onChangeText={setDate} hint="RRRR-MM-DD" keyboardType="numbers-and-punctuation" maxLength={10} />
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Button title="Zgłoś gwarancję" onPress={submit} loading={busy} />
        </>
      )}
    </Screen>
  );
}
