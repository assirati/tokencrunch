/** Autoria, licença e endereço público — usados nos créditos, na página Sobre e no "Como citar". */
export const AUTHOR = {
  name: 'Rodrigo Assirati Dias',
  /** Sobrenome em maiúsculas para a referência ABNT. */
  abnt: 'DIAS, Rodrigo Assirati',
  apa: 'Dias, R. A.',
  /** Link da página pessoal (deixe vazio para mostrar só o nome). */
  url: 'https://assirati.com',
};

/**
 * Rodapé de créditos (autoria, página Sobre, licença, privacidade, uso de IA).
 * Guardado para uma fase futura: mude para `true` para mostrar na home, na página do professor e em /sobre.
 */
export const SHOW_CREDITS = false;

/** Endereço público oficial do jogo (usado no "Como citar" e nas prévias de link). */
export const SITE_URL = 'https://tokencrunch.assirati.com';

export const LICENSE = {
  name: 'CC BY-NC-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br',
};

export const RELEASE_YEAR = 2026;

/** `NEXT_PUBLIC_SITE_URL` permite trocar o endereço (ex.: num fork); sem ela, vale o oficial. */
export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
}
