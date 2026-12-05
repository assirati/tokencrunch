/**
 * Baixa livros de domínio público (Project Gutenberg) para treinar o vocabulário congelado do boss.
 * Os arquivos ficam em scripts/corpus/<idioma>/ (fora do git).
 * Uso: npm run corpus [-- idioma]      (padrão: pt-BR)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface Book {
  id: number;
  slug: string;
}

/** pt-BR: Machado de Assis. en-US: Austen, Dickens, Carroll, Doyle e Shelley. */
const BOOKS: Record<string, { books: Book[]; url: (id: number) => string }> = {
  'pt-BR': {
    books: [
      { id: 55752, slug: 'dom-casmurro' },
      { id: 54829, slug: 'memorias-postumas' },
      { id: 55682, slug: 'quincas-borba' },
      { id: 53101, slug: 'a-mao-e-a-luva' },
      { id: 57001, slug: 'papeis-avulsos' },
    ],
    url: (id) => {
      const s = String(id);
      return `https://gutenberg.pglaf.org/${s.slice(0, -1).split('').join('/')}/${s}/${s}-0.txt`;
    },
  },
  'en-US': {
    books: [
      { id: 1342, slug: 'pride-and-prejudice' },
      { id: 98, slug: 'a-tale-of-two-cities' },
      { id: 11, slug: 'alice-in-wonderland' },
      { id: 1661, slug: 'sherlock-holmes' },
      { id: 84, slug: 'frankenstein' },
    ],
    url: (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
  },
};

/** Remove o cabeçalho e a licença do Gutenberg, que contaminariam o vocabulário. */
function stripGutenberg(text: string): string {
  const start = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/);
  const end = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG|End of (the )?Project Gutenberg/i);
  const from = start >= 0 ? text.indexOf('\n', start) + 1 : 0;
  return text.slice(from, end >= 0 ? end : undefined).trim();
}

async function main() {
  const locale = process.argv[2] ?? 'pt-BR';
  const source = BOOKS[locale];
  if (!source) throw new Error(`Sem livros para ${locale}. Idiomas: ${Object.keys(BOOKS).join(', ')}`);
  const dir = join(process.cwd(), 'scripts', 'corpus', locale);
  mkdirSync(dir, { recursive: true });
  for (const { id, slug } of source.books) {
    const res = await fetch(source.url(id));
    if (!res.ok) throw new Error(`Gutenberg #${id}: HTTP ${res.status}`);
    const body = stripGutenberg(await res.text());
    writeFileSync(join(dir, `${slug}.txt`), body, 'utf8');
    console.log(`#${id} ${slug}: ${body.length.toLocaleString('pt-BR')} caracteres`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
