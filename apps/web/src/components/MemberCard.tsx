'use client';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

/** Karta wykonawcy z kodem QR (companies.member_code) do okazania w oddziale. */
export function MemberCard({ code, company, name }: { code: string; company: string; name: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    if (!code) return;
    QRCode.toString(code, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0F132B', light: '#FFFFFF' } }).then(setSvg).catch(() => setSvg(''));
  }, [code]);
  return (
    <div className="chamfer-card flex flex-col gap-5 p-7 text-white sm:flex-row sm:items-center [background:radial-gradient(360px_240px_at_90%_10%,rgba(179,20,31,0.45),rgba(179,20,31,0)_70%),linear-gradient(115deg,#0F132B_0%,#1B2142_60%,#262C58_100%)]">
      <div className="flex-1">
        <p className="text-sm font-bold text-[#FF9AA2]">Karta wykonawcy</p>
        <p className="mt-1 text-2xl font-black">{company}</p>
        <p className="text-[#D5D9E8]">{name}</p>
        <p className="mt-4 font-mono text-xl tracking-widest">{code || 'Kod w przygotowaniu'}</p>
        <p className="mt-1 text-sm text-[#AEB4CC]">Pokaż kod przy kasie, żeby dopisać punkty.</p>
      </div>
      {svg ? <div role="img" aria-label={`Kod QR karty ${code}`} className="h-40 w-40 shrink-0 rounded-xl bg-white p-2 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
    </div>
  );
}
