/** Autoria, licença e endereço público — usados nos créditos, na página Sobre e no "Como citar". */
export const AUTHOR = {
  name: 'Rodrigo Assirati Dias',
  /** Sobrenome em maiúsculas para a referência ABNT. */
  abnt: 'DIAS, Rodrigo Assirati',
  apa: 'Dias, R. A.',
  /** Link da página pessoal (deixe vazio para mostrar só o nome). */
  url: '',
};

export const LICENSE = {
  name: 'CC BY-NC-SA 4.0',
  url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br',
};

export const RELEASE_YEAR = 2026;

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
  );
}
