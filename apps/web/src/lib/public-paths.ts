/** Strony dostępne bez logowania: wejście do konta i dokumenty wymagane przez App Store i Google Play. */
export const PUBLIC_PATHS = ['/logowanie', '/rejestracja', '/reset-hasla', '/nowe-haslo', '/prywatnosc', '/regulamin', '/pomoc', '/usun-konto', '/zasady'];
export const isPublicPath = (path: string) => PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
/** Strony tylko dla niezalogowanych (zalogowany wraca na start). */
export const AUTH_PATHS = ['/logowanie', '/rejestracja', '/reset-hasla'];
