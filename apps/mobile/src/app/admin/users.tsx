import { roleLabel, space } from '@budmat/theme';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { listUsers, type AdminUser } from '@/data/admin';
import { BackHeader, Card, Loading, Notice, Screen, Segmented, TaskRow, Text, TextField } from '@/ui';

type F = 'wykonawcy' | 'dystrybutorzy' | 'wszyscy';
const pl = new Intl.NumberFormat('pl-PL');

export default function AdminUsers() {
  const [list, setList] = useState<AdminUser[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [f, setF] = useState<F>('wykonawcy');
  const load = useCallback(() => listUsers().then((r) => (r.ok ? (setList(r.data), setErr(null)) : setErr(r.error))), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const shown = useMemo(() => (list ?? []).filter((u) => {
    if (f === 'wykonawcy' && !['wykonawca', 'dyrektor', 'pracownik'].includes(u.role)) return false;
    if (f === 'dystrybutorzy' && u.role !== 'dystrybutor') return false;
    const t = q.trim().toLowerCase();
    return !t || [u.full_name, u.email, u.company_name, u.company_nip, u.member_code].some((x) => x?.toLowerCase().includes(t));
  }), [list, f, q]);
  return (
    <Screen edges={['top', 'bottom']} onRefresh={load}>
      <BackHeader title="Konta" fallback="/admin" />
      <Segmented<F> label="Rodzaj konta" value={f} onChange={setF} options={[
        { value: 'wykonawcy', label: 'Wykonawcy' }, { value: 'dystrybutorzy', label: 'Dystrybutorzy' }, { value: 'wszyscy', label: 'Wszyscy' },
      ]} />
      <TextField label="Szukaj" placeholder="Imię, e-mail, firma, NIP, kod karty" value={q} onChangeText={setQ} autoCapitalize="none" />
      {err ? <Notice tone="bad">{err}</Notice> : null}
      {list ? <Text variant="small" color="muted">{shown.length} z {list.length}</Text> : <Loading />}
      {shown.length ? (
        <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          {shown.map((u, i) => (
            <TaskRow key={u.id} icon={u.company_id ? 'building' : 'users'} title={u.full_name}
              detail={[u.company_name, u.points != null ? `${pl.format(u.points)} pkt` : null, u.email].filter(Boolean).join(' · ')}
              status={u.status === 'blocked' ? 'Zablokowane' : roleLabel[u.role]} tone={u.status === 'blocked' ? 'bad' : u.role === 'admin' ? 'accent' : 'info'}
              href={`/admin/user/${u.id}`} last={i === shown.length - 1} />
          ))}
        </Card>
      ) : list ? <Notice tone="info">Brak kont w tym widoku.</Notice> : null}
      <Text variant="small" color="muted" style={{ marginTop: space[2] }}>Konta firm zatwierdzasz we „Wnioskach do programu”.</Text>
    </Screen>
  );
}
