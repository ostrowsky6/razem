import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** false, dopóki w .env nie ma kluczy projektu Supabase. Aplikacja działa wtedy na danych demonstracyjnych. */
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : null;

/** Id własnej firmy (funkcja my_company w bazie). Admin widzi w RLS wszystkie firmy, więc widoki „moje” filtrują po tym id. */
const NO_COMPANY = '00000000-0000-0000-0000-000000000000';
export async function myCompanyId(): Promise<string> {
  if (!supabase) return NO_COMPANY;
  const { data } = await supabase.rpc('my_company');
  return (data as string | null) ?? NO_COMPANY;
}
export async function myUserId(): Promise<string> {
  if (!supabase) return NO_COMPANY;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? NO_COMPANY;
}
