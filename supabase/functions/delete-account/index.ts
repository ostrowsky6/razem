// Usuwanie konta na żądanie użytkownika (wymóg App Store 5.1.1(v) i Google Play).
// Wywołanie: POST z nagłówkiem Authorization: Bearer <token zalogowanego użytkownika>.
// Funkcja działa po stronie serwera z kluczem service_role, którego aplikacja nigdy nie widzi.
// Usuwa pliki użytkownika, a potem konto w Auth; profil i powiązane dane znikają kaskadowo (FK on delete cascade).
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'Dozwolona jest tylko metoda POST.' });

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json(401, { error: 'Brak tokenu logowania.' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // Kim jest wywołujący: sprawdza to Auth na podstawie tokenu, nie parametru w zapytaniu.
  const { data: who, error: whoErr } = await admin.auth.getUser(token);
  if (whoErr || !who.user) return json(401, { error: 'Sesja wygasła. Zaloguj się ponownie.' });
  const uid = who.user.id;

  // Pliki użytkownika w Społeczności i reklamacjach (folder = id użytkownika).
  for (const bucket of ['community', 'complaints']) {
    const { data: files } = await admin.storage.from(bucket).list(uid, { limit: 1000 });
    if (files?.length) await admin.storage.from(bucket).remove(files.map((f) => `${uid}/${f.name}`));
  }

  const { error: delErr } = await admin.auth.admin.deleteUser(uid);
  if (delErr) return json(500, { error: 'Nie udało się usunąć konta. Spróbuj ponownie później.' });

  return json(200, { ok: true });
});
