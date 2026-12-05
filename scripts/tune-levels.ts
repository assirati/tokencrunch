/**
 * Mostra a calibração de cada variante: tokens iniciais, resultado guloso e da busca
 * em feixe, janela, perfil de combos e meta do Prompt surpresa, e aponta problemas.
 *
 * Uso:
 *   npm run tune                 só mostra
 *   npm run tune -- --write      recalcula e grava as metas do Prompt surpresa
 *                                (src/server/content/<idioma>/calibration.json)
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { levelsFor } from '../src/server/content';
import { calibrateVariant, checkVariant, describeMerges } from '../src/server/content/checks';
import { computeVariant } from '../src/server/levels';

const args = process.argv.slice(2);
const write = args.includes('--write');
const locale = args.find((a) => !a.startsWith('--')) ?? 'pt-BR';
const levels = levelsFor(locale);
if (!levels) throw new Error(`Sem conteúdo para ${locale}`);

if (write) {
  const out: Record<string, { target: number; best: number; randomRate: number }> = {};
  for (const level of levels) {
    for (const variant of level.variants) {
      const cal = calibrateVariant(computeVariant(locale, level, variant));
      if (cal) out[variant.id] = cal;
    }
  }
  const file = join(process.cwd(), 'src', 'server', 'content', locale, 'calibration.json');
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Metas do Prompt surpresa gravadas em ${file}. Rode \`npm run tune\` de novo para conferir.`);
  process.exit(0);
}

let problems = 0;
const titles = new Set<string>();
for (const level of levels) {
  console.log(`\nFASE ${level.id} · Ato ${level.act} · ${level.kind} · ${level.slots} slots`);
  for (const variant of level.variants) {
    const c = computeVariant(locale, level, variant);
    const chars = [...variant.segments.join(' ')].length;
    const g = c.greedy.curve.at(-1);
    const proof = c.proof ? ` | prova ${c.proof.P0}→guloso ${c.proof.Pstar}, meta ${c.proof.target}` : '';
    const cmp = c.compare ? ` | PT ${c.compare.pt} × EN ${c.compare.en}` : '';
    console.log(
      `  ${variant.title.padEnd(26)} ${String(chars).padStart(3)}ch  N0=${c.N0} guloso=${g} B=${c.B} W=${c.W} margem=${c.compactMargin}${proof}${cmp}`,
    );
    console.log(`    ${describeMerges(c)}`);
    const issues = checkVariant(c, locale);
    if (titles.has(variant.title)) issues.push('título repetido');
    titles.add(variant.title);
    for (const i of issues) console.log(`    ⚠ ${i}`);
    problems += issues.length;
  }
}
console.log(problems ? `\n${problems} problema(s).` : '\nTudo calibrado.');
process.exitCode = problems ? 1 : 0;
