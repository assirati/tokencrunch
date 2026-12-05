/** Autoria, licença e endereço público — usados nos créditos, na página Sobre e no "Como citar". */
export const AUTHOR = {
  name: 'Rodrigo Assirati Dias',
  /** Sobrenome em maiúsculas para a referência ABNT. */
  abnt: 'DIAS, Rodrigo Assirati',
  apa: 'Dias, R. A.',
  /** Link do "Entre em contato com o autor", no fim da página Sobre (vazio esconde o link). */
  contact: 'https://www.linkedin.com/in/assirati/',
};

/** Endereço público oficial do jogo (usado no "Como citar" e nas prévias de link). */
export const SITE_URL = 'https://tokencrunch.assirati.com';

export const LICENSE = {
  name: 'CC BY-NC-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br',
};

/** Resumo da licença no idioma da página. */
export function licenseUrl(locale: string): string {
  return locale.startsWith('pt') ? LICENSE.url : 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.en';
}

export const RELEASE_YEAR = 2026;

/** Contador de visitas (GoatCounter: sem cookies, não identifica quem visita). Num fork, troque ou apague. */
export const GOATCOUNTER_URL = 'https://assirati.goatcounter.com/count';

/** `NEXT_PUBLIC_SITE_URL` permite trocar o endereço (ex.: num fork); sem ela, vale o oficial. */
export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
}
