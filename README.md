# TokenCrunch

**Jogue em [tokencrunch.assirati.com](https://tokencrunch.assirati.com)** · criado por [Rodrigo Assirati Dias](https://assirati.com)

Um puzzle em que você é o **tokenizador BPE** de um modelo de linguagem: funda pares de
letras para o texto caber na janela de contexto. Feito para alunos do Ensino Médio e aberto
para qualquer pessoa. Sem cadastro; o progresso fica no navegador.

- **Stack:** Next.js 16 (App Router) · TypeScript · Pixi.js 8 · next-intl · Vitest
- **Idiomas:** PT-BR na v1; a estrutura já está pronta para EN-US e IT.

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine, servidor, assinatura e calibração de todas as fases
npm run lint
npm run build
```

Em desenvolvimento não é preciso configurar nada. Em produção, defina `GAME_SECRET` (ver
`.env.example`).

## Deploy na Vercel

1. Importe o repositório na Vercel (framework detectado: Next.js).
2. Em *Settings → Environment Variables*, crie `GAME_SECRET` com um valor aleatório longo:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
3. Opcional: `NEXT_PUBLIC_SITE_URL`, para usar outro endereço público (num fork, por exemplo). Sem ela, o
   jogo usa `https://tokencrunch.assirati.com` nas prévias de link e no "Como citar".

Trocar o `GAME_SECRET` invalida os saves existentes: os alunos recomeçam da fase 1.

## Como funciona

```
src/engine/      BPE puro (sem DOM), usado no cliente e no servidor
src/server/      conteúdo das fases, HMAC, replay autoritativo (import 'server-only')
src/app/api/     GET /api/game/level · POST /api/game/complete
src/game/        cena Pixi (cápsulas, Lente, Crush, partículas, tubo, laser), áudio sintetizado
src/components/  HUD, resultados, Prompt surpresa, cards, mapa
messages/        textos da interface, cards e página do professor
scripts/         calibração das fases e treino do vocabulário do boss
```

- **Servidor autoritativo, sem banco de dados.** O progresso é um token assinado
  (HMAC-SHA256) guardado no `localStorage`. Ao concluir uma fase, o cliente envia só a lista
  de fusões. O servidor refaz tudo, confere slots e grampos, calcula as estrelas e o tempo
  (medido do pedido da fase até o envio) e devolve um novo save assinado.
- **O que o cliente não recebe antes da hora:** as fases futuras, as outras variantes, a
  frase do Prompt surpresa (revelada só depois do envio) e o vocabulário do boss (só quando a
  fase 10 é liberada). O texto da fase atual vai para o navegador, porque é exibido.
- **Por que não há pré-carga da próxima fase:** o relógio do servidor começa quando a fase
  é pedida. Pré-carregar inflaria o tempo do aluno.
- **Estrelas:** ★ Cabe (N ≤ janela) · ★ Compacto (perto do melhor resultado conhecido; a
  margem encolhe a cada Ato) · ★ Prompt surpresa (o vocabulário funciona numa frase inédita).
  No boss, a terceira estrela é ★ Perfeito.

## Conteúdo das fases

Os textos ficam em `src/server/content/pt-BR/levels.ts`. Eles foram escolhidos pelo **perfil
de combos** medido, e não pela fama. Para ver a calibração:

```bash
npm run tune
```

O teste de conteúdo (`npm test`) falha se alguma variante:

- já começar dentro da janela;
- tiver a janela apertada demais;
- passar de 120 caracteres (145 no corpus);
- tiver título repetido;
- não cumprir a mecânica da própria fase (maiúsculas na 5, `[berry]` na 7, bytes de acento
  na 8, inglês mais caro que português no boss);
- tiver um Prompt surpresa sem dica, sem calibração, com calibração desatualizada ou fácil
  demais.

### Meta do Prompt surpresa

Cada variante tem uma frase-prova e uma dica (`proofHint`), que aparece na tela durante a
fase. A meta da estrela é calibrada para premiar estratégia, e não sorte:

- **alcançável:** uma busca acha a melhor sequência de fusões com o texto cabendo na janela;
- **difícil ao acaso:** 600 partidas com cliques aleatórios ganham a estrela no máximo 15% das
  vezes.

A meta é o maior dos dois valores (melhor resultado possível e percentil 15 das partidas
aleatórias). Depois de mudar um texto, uma frase-prova ou os slots de uma fase, rode:

```bash
npm run tune -- --write   # recalcula as metas (src/server/content/pt-BR/calibration.json)
npm run tune              # confere tudo
```

**Origem dos textos:** trava-línguas do folclore (tradição oral); trechos em domínio público
(Gonçalves Dias, Casimiro de Abreu, José de Alencar, Machado de Assis, Fernando Pessoa,
Camões); textos originais. Textos de terceiros só entram com domínio público confirmado ou
autorização por escrito.

### Vocabulário congelado do boss

O boss usa 1.500 fusões BPE treinadas em cinco livros de Machado de Assis (Project Gutenberg,
domínio público, ortografia da época). O resultado já está versionado em
`src/server/content/pt-BR/vocab-pt.json`. Para refazer:

```bash
npm run corpus        # baixa os livros para scripts/corpus/ (fora do git)
npm run train-vocab   # grava vocab-pt.json
npm run tune          # confere se o boss continua calibrado
```

## Adicionando um idioma

Cada idioma precisa de **fases próprias**: trava-línguas não se traduzem, e no boss o
vocabulário congelado e o texto "estrangeiro" se invertem.

1. `src/i18n/routing.ts`: inclua o idioma em `locales` e os caminhos traduzidos em `pathnames`.
2. `messages/<idioma>.json`: interface, cards e página do professor, com o bloco curricular
   local (ex.: EN-US → AI4K12 e CSTA; IT → DigComp e diretrizes do MIM).
3. `src/server/content/<idioma>/levels.ts` e um vocabulário congelado treinado num corpus
   daquele idioma; registre os dois em `src/server/content/index.ts`.
4. `npm run tune -- <idioma>` e `npm test`.

## Acessibilidade

- HUD, menus, resultados e cards são HTML. Só o tabuleiro é canvas.
- Teclado: setas movem a Lente, Enter funde, H aciona o Pulso Térmico.
- Uma região ARIA-live anuncia pares, fusões e o estado da janela.
- Animações reduzidas (segue `prefers-reduced-motion`, com chave manual) e som desligável.

## Testes automatizados no navegador

Em desenvolvimento, a cena fica exposta em `window.__tcScene`.
`await __tcScene.crushBest()` faz a fusão gulosa, o que ajuda a chegar rápido à tela de
resultado. Esse gancho não existe no build de produção.
