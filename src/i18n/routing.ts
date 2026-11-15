import { defineRouting } from 'next-intl/routing';

/**
 * v1: só PT-BR. Para ligar EN-US ou IT, adicione o idioma em `locales`, crie
 * messages/<idioma>.json e as fases dele em src/server/content/<idioma>/ (cada
 * idioma precisa de textos próprios — trava-línguas não se traduzem).
 */
export const PLANNED_LOCALES = ['pt-BR', 'en-US', 'it-IT'] as const;

export const routing = defineRouting({
  locales: ['pt-BR'],
  defaultLocale: 'pt-BR',
  localePrefix: 'as-needed',
  pathnames: {
    '/': '/',
    '/play': { 'pt-BR': '/jogar' },
    '/play/[level]': { 'pt-BR': '/jogar/[level]' },
    '/classroom': { 'pt-BR': '/sala-de-aula' },
    '/about': { 'pt-BR': '/sobre' },
  },
});

export type Locale = (typeof routing.locales)[number];

export function isLocale(x: string): x is Locale {
  return (routing.locales as readonly string[]).includes(x);
}
