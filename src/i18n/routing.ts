import { defineRouting } from 'next-intl/routing';

/**
 * Dois idiomas, cada um com as próprias fases (trava-línguas não se traduzem): os textos ficam em
 * messages/<idioma>.json e src/server/content/<idioma>/.
 * - O português não tem prefixo; o inglês fica em /en (o código interno continua en-US).
 * - Sem detecção pelo navegador: o link do post abre sempre em português.
 * - Sem cookie de idioma: o jogo não grava cookies.
 */
export const routing = defineRouting({
  locales: ['pt-BR', 'en-US'],
  defaultLocale: 'pt-BR',
  localePrefix: { mode: 'as-needed', prefixes: { 'en-US': '/en' } },
  localeDetection: false,
  localeCookie: false,
  pathnames: {
    '/': '/',
    '/play': { 'pt-BR': '/jogar', 'en-US': '/play' },
    '/play/[level]': { 'pt-BR': '/jogar/[level]', 'en-US': '/play/[level]' },
    '/classroom': { 'pt-BR': '/sala-de-aula', 'en-US': '/classroom' },
    '/about': { 'pt-BR': '/sobre', 'en-US': '/about' },
    '/lab': { 'pt-BR': '/laboratorio', 'en-US': '/lab' },
  },
});

export type Locale = (typeof routing.locales)[number];

export function isLocale(x: string): x is Locale {
  return (routing.locales as readonly string[]).includes(x);
}
