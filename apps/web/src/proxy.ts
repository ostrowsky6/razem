import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import { AUTH_PATHS, isPublicPath } from '@/lib/public-paths';

/**
 * Wersja webowa tylko dla zalogowanych. Sesję sprawdza serwer przed wysłaniem strony
 * (getClaims weryfikuje podpis tokenu). Dane i tak chroni RLS w bazie.
 * Bez kluczy Supabase (tryb demonstracyjny) pilnuje tylko osłona w przeglądarce (AuthGate).
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims?.sub;
  const path = request.nextUrl.pathname;

  if (!signedIn && !isPublicPath(path)) {
    const to = request.nextUrl.clone();
    to.pathname = '/logowanie';
    to.search = path === '/' ? '' : `?dalej=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  if (signedIn && AUTH_PATHS.includes(path)) {
    const to = request.nextUrl.clone();
    to.pathname = '/';
    to.search = '';
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = {
  // Bez plików statycznych, obrazków i ikon.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png|.*\\.(?:svg|png|jpg|jpeg|webp|gif|ico|woff2?)$).*)'],
};
