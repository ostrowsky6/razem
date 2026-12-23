'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useAuth } from '@/components/AuthProvider';
import { isPublicPath } from '@/lib/public-paths';

/** Druga linia osłony: po wylogowaniu i w trybie demonstracyjnym nie pokazuje treści niezalogowanym. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const open = isPublicPath(path);
  useEffect(() => {
    if (status === 'signedOut' && !open) router.replace(path === '/' ? '/logowanie' : `/logowanie?dalej=${encodeURIComponent(path)}`);
  }, [status, open, path, router]);
  if (!open && status !== 'signedIn') return <div className="min-h-[60vh]" aria-busy="true" />;
  return <>{children}</>;
}
