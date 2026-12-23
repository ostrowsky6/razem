import { company } from '@budmat/core';
import { Linking } from 'react-native';

import { urls } from '@/lib/config';
import { BackHeader, Card, ListRow, Screen, Text } from '@/ui';

export default function LegalIndex() {
  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Regulamin i prywatność" fallback="/profile" />
      <Card style={{ paddingVertical: 0 }}>
        <ListRow title="Polityka prywatności" href="/legal/prywatnosc" />
        <ListRow title="Regulamin aplikacji" href="/legal/regulamin" />
        <ListRow title="Zasady społeczności" href="/legal/zasady" />
        <ListRow title="Pomoc i kontakt" subtitle={company.supportEmail} onPress={() => Linking.openURL(`mailto:${company.supportEmail}`)} />
      </Card>
      <Text variant="small" color="muted">Te same dokumenty znajdziesz na stronie {urls.privacy.replace(/^https?:\/\//, '').replace(/\/prywatnosc$/, '')}.</Text>
    </Screen>
  );
}
