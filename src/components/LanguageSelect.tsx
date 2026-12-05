'use client';

import { useEffect, useState } from 'react';

type Option = { locale: string; name: string; href: string };

/** Menu de idiomas com ícone de globo. Um <select> nativo: teclado, leitor de tela e celular já funcionam. */
export function LanguageSelect({ current, label, options, className }: { current: string; label: string; options: Option[]; className?: string }) {
  const [value, setValue] = useState(current);

  // Ao voltar pelo histórico, o navegador pode restaurar a página com o outro idioma marcado.
  useEffect(() => {
    const reset = (e: PageTransitionEvent) => e.persisted && setValue(current);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, [current]);

  return (
    <label className={className ? `lang-select ${className}` : 'lang-select'}>
      <span className="sr-only">{label}</span>
      <svg className="lang-globe" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z" />
      </svg>
      <select
        value={value}
        onChange={(e) => {
          const next = options.find((o) => o.locale === e.target.value);
          if (!next) return;
          setValue(next.locale);
          window.location.assign(next.href);
        }}
      >
        {options.map((o) => (
          <option key={o.locale} value={o.locale} lang={o.locale}>
            {o.name}
          </option>
        ))}
      </select>
      <svg className="lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
