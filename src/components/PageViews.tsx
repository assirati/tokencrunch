'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { GOATCOUNTER_URL } from '@/lib/site';

declare global {
  interface Window {
    goatcounter?: { count?: (vars: { path: string }) => void };
  }
}

let lastPath = '';

/**
 * GoatCounter. O Next troca de página sem recarregar, então a contagem automática fica desligada
 * (no_onload) e cada página é contada aqui. O script carrega depois da página, por isso a espera.
 * Em localhost e na rede local o GoatCounter não conta nada.
 */
export function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    const path = location.pathname + location.search;
    let tries = 0;
    const timer = setInterval(() => {
      const count = window.goatcounter?.count;
      if (count) {
        clearInterval(timer);
        if (path !== lastPath) {
          lastPath = path;
          count({ path });
        }
      } else if (++tries > 100) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [pathname]);

  return (
    <Script
      id="goatcounter"
      src="https://gc.zgo.at/count.js"
      strategy="afterInteractive"
      data-goatcounter={GOATCOUNTER_URL}
      data-goatcounter-settings={JSON.stringify({ no_onload: true })}
    />
  );
}
