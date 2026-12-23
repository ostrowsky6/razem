import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/roboto';

import { AuthGate } from '@/components/AuthGate';
import { AuthProvider } from '@/components/AuthProvider';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { themeBootScript, themeCss } from '@/lib/theme-script';

import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Budmat razem więcej', template: '%s · Budmat razem więcej' },
  description: 'Konferencja i program lojalnościowy Budmat dla wykonawców i firm.',
};

export const viewport: Viewport = { themeColor: '#F4F5F9', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" data-theme="light" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss + '\nhtml[data-theme="dark"] .dark-hide{display:none}html:not([data-theme="dark"]) .light-hide{display:none}' }} />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-dvh">
        <a href="#tresc" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-bm-surface focus:p-3">
          Przejdź do treści
        </a>
        <AuthProvider>
          <SiteHeader />
          <main id="tresc"><AuthGate>{children}</AuthGate></main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
