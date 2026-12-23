import { legalUrls } from '@budmat/core';

/** Adres wersji webowej. Ustaw EXPO_PUBLIC_WEB_URL przed buildem do sklepów. */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? 'https://razem.budmat.com';
export const urls = legalUrls(WEB_URL);
