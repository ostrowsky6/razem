import { palette } from '@budmat/theme';
import MapView, { Marker } from 'react-native-maps';

import type { Branch } from '@/data/loyalty';

/** Mapa oddziałów (iOS: Apple Maps, Android: Google Maps). Na webie jest wersja bez mapy. */
export function BranchMap({ branches, selected, onSelect }: { branches: Branch[]; selected?: string | null; onSelect: (id: string) => void }) {
  const pts = branches.filter((b) => b.lat != null && b.lng != null);
  return (
    <MapView
      style={{ height: 260, borderRadius: 16 }}
      accessibilityLabel="Mapa oddziałów Budmat"
      showsUserLocation
      initialRegion={{ latitude: 52.6, longitude: 19.45, latitudeDelta: 0.9, longitudeDelta: 1.1 }}>
      {pts.map((b) => (
        <Marker
          key={b.id}
          coordinate={{ latitude: b.lat!, longitude: b.lng! }}
          title={b.city}
          description={b.address}
          pinColor={selected === b.id ? palette.navy : palette.red}
          onPress={() => onSelect(b.id)}
        />
      ))}
    </MapView>
  );
}
