import AsyncStorage from '@react-native-async-storage/async-storage';
import { emptyAccountDetails, normalizeNip, type AccountDetails } from '@budmat/core';

import { supabase } from '@/lib/supabase';

/** Dane adresowe i opcjonalny NIP konta (tabela account_details, widzi je tylko właściciel i admin). */
const DEMO_KEY = 'bm-account-details';
const orNull = (v: string) => (v.trim() ? v.trim() : null);

export async function getAccountDetails(uid: string): Promise<AccountDetails> {
  if (!supabase) {
    try { return { ...emptyAccountDetails, ...JSON.parse((await AsyncStorage.getItem(DEMO_KEY)) ?? '{}') }; } catch { return emptyAccountDetails; }
  }
  const { data } = await supabase.from('account_details').select('phone, street, postal_code, city, invoice_name, nip').eq('user_id', uid).maybeSingle();
  if (!data) return emptyAccountDetails;
  return { phone: data.phone ?? '', street: data.street ?? '', postalCode: data.postal_code ?? '', city: data.city ?? '', invoiceName: data.invoice_name ?? '', nip: data.nip ?? '' };
}

export async function saveAccountDetails(uid: string, d: AccountDetails): Promise<{ ok: true } | { ok: false; error: string }> {
  const nip = normalizeNip(d.nip);
  if (!supabase) { await AsyncStorage.setItem(DEMO_KEY, JSON.stringify({ ...d, nip })); return { ok: true }; }
  const { error } = await supabase.from('account_details').upsert({
    user_id: uid, phone: orNull(d.phone), street: orNull(d.street), postal_code: orNull(d.postalCode), city: orNull(d.city), invoice_name: orNull(d.invoiceName), nip: orNull(nip),
  });
  if (!error) return { ok: true };
  const t = error.message.toLowerCase();
  return { ok: false, error: t.includes('network') || t.includes('fetch') || t.includes('abort') ? 'Brak połączenia z internetem. Sprawdź zasięg i spróbuj ponownie.' : t.includes('check constraint') ? 'Sprawdź poprawność pól.' : 'Nie udało się zapisać. Spróbuj ponownie.' };
}
