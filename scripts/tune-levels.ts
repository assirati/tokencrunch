/**
 * Mostra a calibração de cada variante: tokens iniciais, resultado guloso e da busca
 * em feixe, janela, perfil de combos e Prompt surpresa — e aponta problemas.
 * Uso: npm run tune
 */
import { levelsFor } from '../src/server/content';
import { checkVariant, describeMerges } from '../src/server/content/checks';
import { computeVariant } from '../src/server/levels';

const locale = process.argv[2] ?? 'pt-BR';
const levels = levelsFor(locale);
if (!levels) throw new Error(`Sem conteúdo para ${locale}`);

let problems = 0;
const titles = new Set<string>();
for (const level of levels) {
  console.log(`\nFASE ${level.id} · Ato ${level.act} · ${level.kind} · ${level.slots} slots`);
  for (const variant of level.variants) {
    const c = computeVariant(locale, level, variant);
    const chars = [...variant.segments.join(' ')].length;
    const g = c.greedy.curve.at(-1);
    const proof = c.proof ? ` | prova ${c.proof.P0}→${c.proof.Pstar}` : '';
    const cmp = c.compare ? ` | PT ${c.compare.pt} × EN ${c.compare.en}` : '';
    console.log(
      `  ${variant.title.padEnd(26)} ${String(chars).padStart(3)}ch  N0=${c.N0} guloso=${g} B=${c.B} W=${c.W} margem=${c.compactMargin}${proof}${cmp}`,
    );
    console.log(`    ${describeMerges(c)}`);
    const issues = checkVariant(c);
    if (titles.has(variant.title)) issues.push('título repetido');
    titles.add(variant.title);
    for (const i of issues) console.log(`    ⚠ ${i}`);
    problems += issues.length;
  }
}
console.log(problems ? `\n${problems} problema(s).` : '\nTudo calibrado.');
process.exitCode = problems ? 1 : 0;
