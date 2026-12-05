# TokenCrunch

**Jogue em [tokencrunch.assirati.com](https://tokencrunch.assirati.com)** · English edition: [tokencrunch.assirati.com/en](https://tokencrunch.assirati.com/en) · criado por [Rodrigo Assirati Dias](https://assirati.com)

Um puzzle em que você é o **tokenizador BPE** de um modelo de linguagem: funda pares de
letras para o texto caber na janela de contexto. Feito para alunos do Ensino Médio e aberto
para qualquer pessoa. São 16 fases, cerca de 40 minutos, sem cadastro. O progresso fica no
navegador.

- **Stack:** Next.js 16 (App Router) · TypeScript · Pixi.js 8 · next-intl · Vitest
- **Idiomas:** português (sem prefixo, `/jogar`) e inglês (`/en`, `/en/play`). O site não
  detecta o idioma do navegador. O link sem prefixo sempre abre em português. A home, o mapa,
  o Laboratório, a sala de aula e o Sobre têm um menu de idiomas (ícone de globo) no canto
  superior direito.

## Rodando

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # motor, servidor, assinatura, migração do save e calibração das fases
npm run typecheck
npm run lint
npm run tune       # calibração das fases em português (npm run tune -- en-US para o inglês)
npm run build
```

Em desenvolvimento não é preciso configurar nada. Em produção, defina `GAME_SECRET` (ver
`.env.example`).

## Deploy na Vercel

1. Importe o repositório na Vercel (framework detectado: Next.js).
2. Em *Settings › Environment Variables*, crie `GAME_SECRET` com um valor aleatório longo:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
3. Opcional: `NEXT_PUBLIC_SITE_URL`, para usar outro endereço público (num fork, por exemplo). Sem ela, o
   jogo usa `https://tokencrunch.assirati.com` nas prévias de link, no hreflang e no "Como citar".

Trocar o `GAME_SECRET` invalida os saves existentes. Os alunos recomeçam da fase 1.

### Contagem de visitas

O site usa o [GoatCounter](https://www.goatcounter.com), que não usa cookies e não identifica
quem visita (`src/components/PageViews.tsx`). Como o Next troca de página sem recarregar, cada
página é contada pelo componente, e a contagem automática fica desligada. Em localhost e na rede
local o GoatCounter não conta nada. Num fork, troque ou apague `GOATCOUNTER_URL` em
`src/lib/site.ts`.

## Fases

| Ato | Fases | Mecânica nova |
|---|---|---|
| I · O algoritmo | 1 a 4 | tutorial (1), grampos entre palavras (3), desafio do ato (4) |
| II · Trava-línguas | 5 a 9 | sem contagem de pares (5), maiúsculas contam (6), poucos slots (7), desafio (8), strawberry (9) |
| III · A era dos LLMs | 10 a 13 | bytes de acento (10), corpus com vários textos (11), desafio (12), boss (13) |
| IV · Além das letras | 14 a 16 | números em grupos de até 3 dígitos (14), emoji e japonês em bytes (15), desafio final (16) |

Cada fase tem 5 textos. O botão "Outro texto" sorteia outro, e cada texto guarda o próprio
recorde. Depois de cada fase aparece um card que dá nome ao que o jogador acabou de fazer. Os
cards ficam guardados no mapa.

No **boss**, o vocabulário fica congelado, treinado em livros de uma língua, e o texto vem na
outra. Na edição em português, um vocabulário português lê inglês. Na edição em inglês, um
vocabulário inglês lê português. Nas duas, a língua estrangeira custa mais tokens, e o card
explica que no mundo real o inglês costuma sair mais barato.

## Laboratório

Em `/laboratorio` (`/en/lab`), aberto desde o início. A pessoa digita até 120 caracteres e
funde os pares à mão ou pede ao BPE a próxima fusão gulosa. Também pode ver os IDs. Usa as
regras do Ato IV (grampos, bytes e números). Roda só no navegador, sem servidor, estrelas ou
save.

## Como funciona

```
src/engine/      BPE puro (sem DOM), usado no cliente e no servidor
src/server/      conteúdo das fases, HMAC, replay autoritativo (import 'server-only')
src/app/api/     GET /api/game/level · POST /api/game/complete
src/game/        cena Pixi (cápsulas, Lente, Crush, partículas, tubo, laser), áudio sintetizado
src/components/  HUD, resultados, Prompt surpresa, cards, mapa, Laboratório, seletor de idioma
src/shared/      tipos da API, estrutura dos atos e migração do save
src/i18n/        rotas por idioma (next-intl)
messages/        textos da interface, cards e página do professor (pt-BR.json, en-US.json)
scripts/         calibração das fases, download do corpus e treino do vocabulário do boss
```

- **Servidor autoritativo, sem banco de dados.** O progresso é um token assinado
  (HMAC-SHA256) guardado no `localStorage`, com uma chave para cada idioma. Ao concluir uma
  fase, o cliente envia só a lista de fusões. O servidor refaz tudo, confere slots e grampos,
  calcula as estrelas e o tempo (medido do pedido da fase até o envio) e devolve um novo save
  assinado.
- **O que o cliente só recebe na hora certa:** as fases futuras, as outras variantes, a
  frase do Prompt surpresa (revelada depois do envio) e o vocabulário do boss (enviado com a
  fase 13). O texto da fase atual vai para o navegador, porque é exibido.
- **Por que não há pré-carga da próxima fase:** o relógio do servidor começa quando a fase
  é pedida. Pré-carregar inflaria o tempo do aluno.
- **Saves antigos:** a versão de 10 fases gravava um save v1. O servidor e o cliente
  convertem esse save para as 16 fases (`src/shared/save.ts`), e quem já jogou mantém as
  estrelas e os recordes.
- **Estrelas:** ★ Cabe (N ≤ janela) · ★ Compacto (perto do melhor resultado conhecido; a
  margem encolhe a cada Ato) · ★ Prompt surpresa (o vocabulário funciona numa frase inédita).
  No boss, a terceira estrela é ★ Perfeito.

## Conteúdo das fases

Os textos ficam em `src/server/content/<idioma>/levels.ts`. A escolha de cada texto segue o
**perfil de combos** medido (quantas vezes os pares se repetem). O teste de conteúdo
(`npm test`) roda nos dois idiomas e falha se alguma variante:

- já começar dentro da janela;
- tiver a janela apertada demais;
- passar de 120 caracteres (145 no corpus e nos desafios);
- tiver título repetido;
- não cumprir a mecânica da própria fase (maiúsculas na 6, `[berry]` na 9, bytes de acento
  na 10, língua estrangeira mais cara que a nativa no boss, dígitos fundidos na 14, bytes de
  emoji ou japonês fundidos na 15);
- tiver um Prompt surpresa sem dica, sem calibração, com calibração desatualizada ou fácil
  demais.

### Meta do Prompt surpresa

Cada variante tem uma frase-prova e uma dica (`proofHint`), que aparece na tela durante a
fase. A meta da estrela premia estratégia:

- **alcançável:** uma busca acha a melhor sequência de fusões com o texto cabendo na janela;
- **difícil ao acaso:** 600 partidas com cliques aleatórios ganham a estrela no máximo 15% das
  vezes.

A meta é o maior dos dois valores (melhor resultado possível e percentil 15 das partidas
aleatórias). Depois de mudar um texto, uma frase-prova ou os slots de uma fase, rode:

```bash
npm run tune -- --write          # recalcula as metas em português (pt-BR/calibration.json)
npm run tune                     # confere tudo
npm run tune -- en-US --write    # o mesmo para o inglês (en-US/calibration.json)
npm run tune -- en-US
```

### Origem dos textos

Textos de terceiros só entram com domínio público confirmado ou autorização por escrito.

- **Português:** trava-línguas do folclore e ditados populares (tradição oral); trechos em
  domínio público de Gonçalves Dias, Casimiro de Abreu, José de Alencar, Machado de Assis,
  Olavo Bilac, Castro Alves, Fernando Pessoa e Camões; textos originais.
- **Inglês:** trava-línguas tradicionais e ditados (tradição oral); Betty Botter, de Carolyn
  Wells (1899); trechos em domínio público de Shakespeare, Dickens, Austen, Poe, Dickinson,
  Wordsworth e Blake; trava-línguas brasileiros no boss; textos originais.

### Vocabulário congelado do boss

O boss usa 1.500 fusões BPE treinadas num corpus do Project Gutenberg (domínio público). O
resultado já está versionado:

- `src/server/content/pt-BR/vocab-pt.json`: cinco livros de Machado de Assis, na ortografia
  da época;
- `src/server/content/en-US/vocab-en.json`: *Pride and Prejudice*, *A Tale of Two Cities*,
  *Alice's Adventures in Wonderland*, *The Adventures of Sherlock Holmes* e *Frankenstein*.

Para refazer (os livros baixados ficam em `scripts/corpus/<idioma>/`, fora do git):

```bash
npm run corpus                  # baixa os livros em português
npm run train-vocab             # grava vocab-pt.json
npm run corpus -- en-US         # baixa os livros em inglês
npm run train-vocab -- en-US    # grava vocab-en.json
npm run tune && npm run tune -- en-US   # confere se o boss continua calibrado
```

## Adicionando um idioma

Cada idioma precisa de **fases próprias**. Trava-línguas não se traduzem, e no boss o
vocabulário congelado e o texto estrangeiro se invertem.

1. `src/i18n/routing.ts`: inclua o idioma em `locales`, o prefixo em `localePrefix.prefixes`
   e os caminhos traduzidos em `pathnames`. Em `src/components/LanguageSwitch.tsx`, inclua o
   nome do idioma (escrito nele mesmo) para o menu do globo.
2. `messages/<idioma>.json`: interface, cards e página do professor, com o bloco curricular
   local (a edição em inglês usa AI4K12 e CSTA).
3. `src/server/content/<idioma>/levels.ts`, um vocabulário congelado treinado num corpus
   daquele idioma (inclua os livros em `scripts/fetch-corpus.ts` e o alvo em
   `scripts/train-vocab.ts`) e o registro em `src/server/content/index.ts`.
4. `npm run tune -- <idioma> --write`, `npm run tune -- <idioma>` e `npm test`.

## Acessibilidade

- HUD, menus, resultados e cards são HTML. Só o tabuleiro é canvas.
- Teclado: setas movem a Lente, Enter funde, H aciona o Pulso Térmico.
- Uma região ARIA-live anuncia pares, fusões e o estado da janela.
- Animações reduzidas (segue `prefers-reduced-motion`, com chave manual) e som desligável.

## Testes automatizados no navegador

Em desenvolvimento, a cena fica exposta em `window.__tcScene`.
`await __tcScene.crushBest()` faz a fusão gulosa, o que ajuda a chegar rápido à tela de
resultado. Esse gancho não existe no build de produção.

## Licença

[CC BY-NC-SA 4.0](LICENSE). Os textos em domínio público continuam em domínio público, e as
bibliotecas e fontes mantêm as próprias licenças.
