/**
 * Baixa livros em português de domínio público (Machado de Assis, Project Gutenberg)
 * para treinar o vocabulário congelado do boss. Os arquivos ficam em scripts/corpus/
 * (fora do git). Uso: npm run corpus
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOOKS: Array<{ id: number; slug: string }> = [
  { id: 55752, slug: 'dom-casmurro' },
  { id: 54829, slug: 'memorias-postumas' },
  { id: 55682, slug: 'quincas-borba' },
  { id: 53101, slug: 'a-mao-e-a-luva' },
  { id: 57001, slug: 'papeis-avulsos' },
];

const MIRROR = 'https://gutenberg.pglaf.org';
const dir = join(process.cwd(), 'scripts', 'corpus');

function mirrorPath(id: number): string {
  const s = String(id);
  return `${s.slice(0, -1).split('').join('/')}/${s}/${s}-0.txt`;
}

/** Remove o cabeçalho e a licença em inglês do Gutenberg, que contaminariam o vocabulário. */
function stripGutenberg(text: string): string {
  const start = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/);
  const end = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG|End of (the )?Project Gutenberg/i);
  const from = start >= 0 ? text.indexOf('\n', start) + 1 : 0;
  return text.slice(from, end >= 0 ? end : undefined).trim();
}

async function main() {
  mkdirSync(dir, { recursive: true });
  for (const { id, slug } of BOOKS) {
    const res = await fetch(`${MIRROR}/${mirrorPath(id)}`);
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
