/**
 * Treina o vocabulário BPE congelado usado no boss (fase 13), com as mesmas regras do Ato 3
 * (grampos + bytes). Lê scripts/corpus/<idioma>/*.txt (npm run corpus -- <idioma>) e grava
 * src/server/content/<idioma>/vocab-<língua>.json com cada fusão como par de listas de bytes.
 * Uso: npm run train-vocab [-- idioma] [quantidade]      (padrão: pt-BR, 1500)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pretokenize } from '../src/engine/pretokenize';
import { symbolToByte } from '../src/engine/encoding';

/**
 * `straightQuotes`: troca aspas e apóstrofos curvos pelos retos, que é o que se digita (don't, não don’t).
 * O pt-BR fica sem a troca para o vocabulário continuar idêntico ao que calibrou as fases.
 */
const TARGETS: Record<string, { file: string; source: string; straightQuotes?: boolean }> = {
  'pt-BR': { file: 'vocab-pt.json', source: 'Machado de Assis (Project Gutenberg, domínio público)' },
  'en-US': {
    file: 'vocab-en.json',
    source: 'Jane Austen, Charles Dickens, Lewis Carroll, Arthur Conan Doyle, Mary Shelley (Project Gutenberg, public domain)',
    straightQuotes: true,
  },
};

const args = process.argv.slice(2);
const isCount = (a: string) => /^[0-9]+$/.test(a);
const locale = args.find((a) => !isCount(a)) ?? 'pt-BR';
const MERGES = Number(args.find(isCount) ?? 1500);
const target = TARGETS[locale];
if (!target) throw new Error(`Sem configuração para ${locale}. Idiomas: ${Object.keys(TARGETS).join(', ')}`);
const corpusDir = join(process.cwd(), 'scripts', 'corpus', locale);
const outFile = join(process.cwd(), 'src', 'server', 'content', locale, target.file);

const files = readdirSync(corpusDir).filter((f) => f.endsWith('.txt'));
if (!files.length) throw new Error(`Corpus vazio: rode "npm run corpus -- ${locale}" antes.`);

// 1. Frequência de cada pedaço pré-tokenizado ("▁palavra", ",", …).
const freq = new Map<string, number>();
for (const f of files) {
  let text = readFileSync(join(corpusDir, f), 'utf8').replace(/\s+/g, ' ');
  if (target.straightQuotes) text = text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  for (const chunk of pretokenize(text, { locks: true, byteLevel: true })) {
    const key = chunk.join('');
    freq.set(key, (freq.get(key) ?? 0) + 1);
  }
}

// 2. Palavras como listas de IDs inteiros (0–255 bytes; fusões a partir de 256).
const words: Array<{ ids: number[]; n: number }> = [];
for (const [key, n] of freq) words.push({ ids: [...key].map(symbolToByte), n });
const bytesOf: number[][] = Array.from({ length: 256 }, (_, b) => [b]);
const merges: Array<[number[], number[]]> = [];

for (let m = 0; m < MERGES; m++) {
  const counts = new Map<number, number>();
  const first = new Map<number, number>();
  let order = 0;
  for (const w of words) {
    const last = new Map<number, number>();
    for (let i = 0; i < w.ids.length - 1; i++) {
      const k = w.ids[i] * 65536 + w.ids[i + 1];
      const prev = last.get(k);
      if (prev !== undefined && i === prev + 1) continue;
      last.set(k, i);
      counts.set(k, (counts.get(k) ?? 0) + w.n);
      if (!first.has(k)) first.set(k, order++);
    }
  }
  let best = -1;
  let bestCount = 0;
  for (const [k, c] of counts) {
    if (c > bestCount || (c === bestCount && first.get(k)! < first.get(best)!)) {
      best = k;
      bestCount = c;
    }
  }
  if (best < 0 || bestCount < 2) break;
  const a = Math.floor(best / 65536);
  const b = best % 65536;
  const id = bytesOf.length;
  bytesOf.push([...bytesOf[a], ...bytesOf[b]]);
  merges.push([bytesOf[a], bytesOf[b]]);
  for (const w of words) {
    if (w.ids.length < 2) continue;
    const out: number[] = [];
    for (let i = 0; i < w.ids.length; i++) {
      if (i < w.ids.length - 1 && w.ids[i] === a && w.ids[i + 1] === b) {
        out.push(id);
        i++;
      } else out.push(w.ids[i]);
    }
    w.ids = out;
  }
  if ((m + 1) % 250 === 0) console.log(`${m + 1} fusões…`);
}

writeFileSync(outFile, JSON.stringify({ source: target.source, merges }) + '\n', 'utf8');
const sample = merges
  .slice(0, 40)
  .map(([x, y]) => new TextDecoder().decode(new Uint8Array([...x, ...y])).replace(/ /g, '▁'))
  .join(' ');
console.log(`${merges.length} fusões gravadas em ${outFile}\nprimeiras: ${sample}`);
