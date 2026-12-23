import type { LegalDoc } from '@budmat/core';

export function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <article className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-4xl font-black tracking-tight">{doc.title}</h1>
      <p className="mt-2 text-sm text-bm-muted">Ostatnia aktualizacja: {doc.updated}</p>
      <p className="mt-6 text-lg text-bm-ink-2">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-2xl font-black">{s.heading}</h2>
          {s.paragraphs.map((p) => (
            <p key={p} className="mt-3 leading-relaxed text-bm-ink-2">{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
