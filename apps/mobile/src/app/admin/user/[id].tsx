import { roleLabel, roles, space, type Role } from '@budmat/theme';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, View } from 'react-native';

import { useLoadOnFocus } from '@/lib/useLoadOnFocus';
import { useAuth } from '@/auth/AuthProvider';
import { getUserDetails, listUsers, setUserBlocked, setUserRole, type AdminUser, type UserDetails } from '@/data/admin';
import { BackHeader, Badge, Button, Card, ListRow, Loading, Notice, Screen, Text } from '@/ui';

const pl = new Intl.NumberFormat('pl-PL');
const dt = (d: string | null) => (d ? new Date(d).toLocaleString('pl-PL', { dateStyle: 'medium', timeStyle: 'short' }) : 'nigdy');

export default function AdminUser() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuth();
  const [u, setU] = useState<AdminUser | null>(null);
  const [d, setD] = useState<UserDetails>(null);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const load = useCallback(async () => {
    const r = await listUsers();
    if (r.ok) setU(r.data.find((x) => x.id === id) ?? null); else setMsg({ tone: 'bad', text: r.error });
    setD(await getUserDetails(id));
  }, [id]);
  useLoadOnFocus(load);
  if (!u) return <Screen><BackHeader title="Konto" fallback="/admin/users" />{msg ? <Notice tone="bad">{msg.text}</Notice> : <Loading rows={2} />}</Screen>;
  const me = u.id === profile?.id;

  function changeRole(role: Role) {
    if (role === u!.role) return;
    Alert.alert('Zmienić rolę?', `${u!.full_name}: ${roleLabel[u!.role]} → ${roleLabel[role]}`, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Zmień', onPress: async () => { const r = await setUserRole(u!.id, role); setMsg(r.ok ? { tone: 'ok', text: 'Rola zmieniona.' } : { tone: 'bad', text: r.error }); load(); } },
    ]);
  }
  function toggleBlock() {
    const block = u!.status !== 'blocked';
    Alert.alert(block ? 'Zablokować konto?' : 'Odblokować konto?', block ? 'Użytkownik straci dostęp do programu i społeczności.' : 'Użytkownik odzyska dostęp.', [
      { text: 'Anuluj', style: 'cancel' },
      { text: block ? 'Zablokuj' : 'Odblokuj', style: block ? 'destructive' : 'default', onPress: async () => { const r = await setUserBlocked(u!.id, block); setMsg(r.ok ? { tone: 'ok', text: block ? 'Konto zablokowane.' : 'Konto odblokowane.' } : { tone: 'bad', text: r.error }); load(); } },
    ]);
  }
  const address = d ? [d.street, [d.postal_code, d.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') : '';

  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title={u.full_name} fallback="/admin/users" />
      <View style={{ flexDirection: 'row', gap: space[2], flexWrap: 'wrap' }}>
        <Badge tone={u.role === 'admin' ? 'accent' : 'info'} text={roleLabel[u.role]} />
        {u.status === 'blocked' ? <Badge tone="bad" text="Zablokowane" /> : null}
      </View>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Card style={{ padding: 0, gap: 0 }}>
        <ListRow title={u.email} subtitle="E-mail" onPress={() => Linking.openURL(`mailto:${u.email}`)} />
        {d?.phone ? <ListRow title={d.phone} subtitle="Telefon" onPress={() => Linking.openURL(`tel:${d.phone!.replace(/\s/g, '')}`)} /> : null}
        {address ? <ListRow title={address} subtitle="Adres" /> : null}
        {d?.invoice_name || d?.nip ? <ListRow title={[d.invoice_name, d.nip && `NIP ${d.nip}`].filter(Boolean).join(' · ')} subtitle="Dane do faktury" /> : null}
        <ListRow title={`Założone ${dt(u.created_at)}`} subtitle={`Ostatnie logowanie: ${dt(u.last_sign_in_at)}`} />
      </Card>
      {u.company_id ? (
        <Card style={{ padding: 0, gap: 0 }}>
          <ListRow title={u.company_name ?? 'Firma'} subtitle={`${pl.format(u.points ?? 0)} pkt · karta ${u.member_code ?? '—'}${u.company_nip ? ` · NIP ${u.company_nip}` : ''}`} href={`/admin/company/${u.company_id}`} />
        </Card>
      ) : null}
      <Text variant="h3" accessibilityRole="header">Rola</Text>
      {me ? <Notice tone="info">Nie zmieniasz roli własnego konta, żeby nie stracić dostępu do panelu.</Notice> : (
        <Card style={{ padding: 0, gap: 0 }}>
          {roles.map((r) => <ListRow key={r} title={roleLabel[r]} badge={r === u.role ? 'Obecna' : undefined} onPress={() => changeRole(r)} />)}
        </Card>
      )}
      {!me ? <Button title={u.status === 'blocked' ? 'Odblokuj konto' : 'Zablokuj konto'} variant="danger" onPress={toggleBlock} /> : null}
      <Button title="Wróć do listy" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}
