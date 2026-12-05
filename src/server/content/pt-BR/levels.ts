import 'server-only';
import type { LevelDef } from '../types';

const FOLK = 'Trava-língua do folclore brasileiro (tradição oral)';
const SAYINGS = 'Ditados populares (tradição oral)';
const ORIGINAL = 'Texto original do TokenCrunch';
const BOSS_SOURCE = 'Trava-língua tradicional em inglês; palavra do dicionário';

const ACT1 = { windowFactor: 0.45, compactFactor: 0.5, proofSlack: 2, useBeam: false } as const;
const ACT1_CHALLENGE = { windowFactor: 0.38, compactFactor: 0.4, proofSlack: 2, useBeam: false, challenge: true } as const;
const ACT2 = { windowFactor: 0.32, compactFactor: 0.3, proofSlack: 1, useBeam: true } as const;
const ACT2_CHALLENGE = { windowFactor: 0.28, compactFactor: 0.25, proofSlack: 1, useBeam: true, challenge: true } as const;
const ACT3 = { windowFactor: 0.22, compactFactor: 0, proofSlack: 1, useBeam: true } as const;
const ACT3_CHALLENGE = { windowFactor: 0.2, compactFactor: 0, proofSlack: 1, useBeam: true, challenge: true } as const;
const ACT4 = { windowFactor: 0.25, compactFactor: 0.2, proofSlack: 1, useBeam: true } as const;
const ACT4_FINAL = { windowFactor: 0.2, compactFactor: 0, proofSlack: 1, useBeam: true, challenge: true } as const;

const CHARS = { locks: false, byteLevel: false };
const LOCKS = { locks: true, byteLevel: false };
const BYTES = { locks: true, byteLevel: true };
const DIGITS = { locks: true, byteLevel: false, digits: 3 } as const;
const EMOJI = { locks: true, byteLevel: true, byteDisplay: 'generic' } as const;
const FINAL = { locks: true, byteLevel: true, byteDisplay: 'generic', digits: 3 } as const;

/**
 * Textos escolhidos pelo "perfil de combos" medido (npm run tune), não pela fama.
 * Regra: todo texto de terceiros é de domínio público confirmado.
 * Os ids das variantes antigas (f1-…f10-) seguem a numeração de 10 fases: não mudam, porque os recordes dependem deles.
 */
export const LEVELS_PT_BR: LevelDef[] = [
  // ---------------------------------------------------------------- Ato I · O algoritmo
  {
    id: 1,
    act: 1,
    kind: 'standard',
    rules: CHARS,
    showPairCount: true,
    slots: 4,
    ...ACT1,
    card: 'token',
    variants: [
      { id: 'f1-banana-bandana', title: 'Banana Bandana', segments: ['banana bandana cabana banana'], proof: 'bacana banana', proofHint: 'mais palavras terminadas em -ana', source: ORIGINAL },
      { id: 'f1-panela-janela', title: 'Panela na Janela', segments: ['panela janela canela panela'], proof: 'canela amarela', proofHint: 'palavras terminadas em -ela', source: ORIGINAL },
      { id: 'l1-caneca-boneca', title: 'Caneca e Boneca', segments: ['caneca boneca peteca caneca'], proof: 'sapeca boneca', proofHint: 'palavras terminadas em -eca', source: ORIGINAL },
      { id: 'l1-pipoca-pacoca', title: 'Pipoca e Paçoca', segments: ['pipoca paçoca minhoca pipoca'], proof: 'mandioca pipoca', proofHint: 'palavras terminadas em -oca', source: ORIGINAL },
      { id: 'l1-salada-estrada', title: 'Salada na Estrada', segments: ['salada piada estrada salada'], proof: 'escada molhada', proofHint: 'palavras terminadas em -ada', source: ORIGINAL },
    ],
  },
  {
    id: 2,
    act: 1,
    kind: 'standard',
    rules: CHARS,
    showPairCount: true,
    slots: 4,
    ...ACT1,
    card: 'gage',
    variants: [
      { id: 'f2-andando-cantando', title: 'Andando e Cantando', segments: ['cantando falando pensando andando'], proof: 'nadando jogando sonhando', proofHint: 'outros verbos terminados em -ando', source: ORIGINAL },
      { id: 'f2-cantava-falava', title: 'Cantava e Falava', segments: ['cantava falava pensava andava'], proof: 'nadava jogava sonhava', proofHint: 'outros verbos terminados em -ava', source: ORIGINAL },
      { id: 'f2-comia-bebia', title: 'Comia e Bebia', segments: ['comia bebia corria dormia'], proof: 'partia sorria vivia', proofHint: 'outros verbos terminados em -ia', source: ORIGINAL },
      { id: 'l2-correndo-comendo', title: 'Correndo e Comendo', segments: ['correndo bebendo comendo vendendo'], proof: 'lendo escrevendo vivendo', proofHint: 'outros verbos terminados em -endo', source: ORIGINAL },
      { id: 'l2-cantou-falou', title: 'Cantou e Falou', segments: ['cantou falou pensou andou'], proof: 'nadou jogou sonhou', proofHint: 'outros verbos terminados em -ou', source: ORIGINAL },
    ],
  },
  {
    id: 3,
    act: 1,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: true,
    slots: 5,
    ...ACT1,
    card: 'pretok',
    variants: [
      { id: 'f3-gato-pato-rato', title: 'Gato, Pato, Rato', segments: ['o gato, o pato, o rato e o prato do gato'], proof: 'o prato do pato', proofHint: 'os mesmos bichos e objetos', source: ORIGINAL },
      { id: 'f3-casa-cama-capa', title: 'A Casa, a Cama, a Capa', segments: ['a casa, a cama, a capa e a caixa da casa'], proof: 'a capa da cama', proofHint: 'palavras que começam com ca-', source: ORIGINAL },
      { id: 'l3-bola-cola-mola', title: 'A Bola, a Cola, a Mola', segments: ['a bola, a cola, a mola e a sola da bola'], proof: 'a mola da bola', proofHint: 'palavras terminadas em -ola', source: ORIGINAL },
      { id: 'l3-pao-mao-cao', title: 'O Pão, a Mão, o Cão', segments: ['o pão, a mão, o cão e o chão do pão'], proof: 'o cão da mão', proofHint: 'palavras terminadas em -ão', source: ORIGINAL },
      { id: 'l3-dente-pente', title: 'O Dente, o Pente, a Gente', segments: ['o dente, a gente, o pente e a mente da gente'], proof: 'o pente da gente', proofHint: 'palavras terminadas em -ente', source: ORIGINAL },
    ],
  },
  {
    id: 4,
    act: 1,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: true,
    slots: 6,
    ...ACT1_CHALLENGE,
    card: 'order',
    variants: [
      { id: 'l4-quem-pulou', title: 'Quem Pulou, Quem Nadou', segments: ['O gato pulou, o pato nadou, o rato roubou e o sapo cantou. Depois todos voltaram para casa.'], proof: 'o rato nadou e cantou', proofHint: 'bichos e verbos terminados em -ou', source: ORIGINAL },
      { id: 'l4-varanda', title: 'Festa na Varanda', segments: ['A menina cantava, o menino pulava e a vizinha dançava na varanda da casa amarela.'], proof: 'a vizinha cantava e pulava', proofHint: 'verbos terminados em -ava', source: ORIGINAL },
      { id: 'l4-padeiro', title: 'O Café do Padeiro', segments: ['O padeiro, o sapateiro e o carteiro tomaram café com o jardineiro e o marceneiro.'], proof: 'o carteiro e o padeiro', proofHint: 'profissões terminadas em -eiro', source: ORIGINAL },
      { id: 'l4-amanha', title: 'Planos para Amanhã', segments: ['Amanhã cedo vou acordar, tomar banho, comer, estudar e depois sair para jogar e nadar.'], proof: 'vou nadar e estudar', proofHint: 'verbos terminados em -ar', source: ORIGINAL },
      { id: 'l4-cidade', title: 'Cidade da Saudade', segments: ['A cidade grande tem bondade, saudade, verdade e muita vontade de felicidade.'], proof: 'a verdade da cidade', proofHint: 'palavras terminadas em -dade', source: ORIGINAL },
    ],
  },
  // ---------------------------------------------------------------- Ato II · Trava-línguas
  {
    id: 5,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 7,
    ...ACT2,
    variants: [
      { id: 'f4-bagre-branco', title: 'Bagre Branco', segments: ['Bagre branco, branco bagre, bagre branco, branco bagre.'], proof: 'um bagre bravo e branco', proofHint: 'o bagre e o branco numa frase nova', source: FOLK },
      { id: 'f4-fio-a-fio', title: 'Fio a Fio', segments: ['Fia, fio a fio, fino fio, frio a frio.'], proof: 'o fio frio', proofHint: 'as mesmas palavras em outra ordem', source: FOLK },
      { id: 'f4-doce-batata', title: 'Doce de Batata', segments: ['O doce perguntou ao doce qual é o doce mais doce que o doce de batata-doce.'], proof: 'o doce mais doce', proofHint: 'a palavra que mais se repete', source: FOLK },
      { id: 'l5-tres-tigres', title: 'Três Tigres Tristes', segments: ['Três pratos de trigo para três tigres tristes. Três tigres tristes para três pratos de trigo.'], proof: 'o trigo do tigre triste', proofHint: 'os tigres e o trigo', source: FOLK },
      { id: 'l5-rato-roma', title: 'O Rato e o Rei de Roma', segments: ['O rato roeu a roupa do rei de Roma, e a rainha, com raiva, resolveu remendar.'], proof: 'a roupa da rainha', proofHint: 'o rei, a rainha e a roupa', source: FOLK },
    ],
  },
  {
    id: 6,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 8,
    ...ACT2,
    mechanic: 'case',
    card: 'sennrich',
    variants: [
      { id: 'f5-papa-papao', title: 'O Papa Papão', segments: ['Se o Papa papasse papa, se o Papa papasse pão, se o Papa tudo papasse, seria um Papa papão.'], proof: 'o papa do Papa', proofHint: 'papa com e sem maiúscula', source: FOLK },
      { id: 'f5-rosa-da-rosa', title: 'A Rosa da Rosa', segments: ['A Rosa deu uma rosa à Rosinha, e a rosa da Rosa é mais rosa que a rosa da Rosinha.'], proof: 'a rosa de Rosa', proofHint: 'rosa com e sem maiúscula', source: ORIGINAL },
      { id: 'l6-clara', title: 'A Clara e a Clara', segments: ['A Clara acha que a clara do ovo é mais clara que a gema, e a Clara clareia a clara.'], proof: 'a clara da Clara', proofHint: 'clara com e sem maiúscula', source: ORIGINAL },
      { id: 'l6-branca', title: 'A Blusa da Branca', segments: ['A Branca tem uma blusa branca, e a blusa branca da Branca é mais branca que a neve branca.'], proof: 'a blusa da Branca', proofHint: 'branca com e sem maiúscula', source: ORIGINAL },
      { id: 'l6-bela-flor', title: 'A Bela e a Flor', segments: ['A Bela é bela. A Bela é mais bela que a bela Flor, e a Flor é mais bela que a Bela.'], proof: 'a flor da Bela', proofHint: 'bela com e sem maiúscula', source: ORIGINAL },
    ],
  },
  {
    id: 7,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 6,
    ...ACT2,
    card: 'cost',
    variants: [
      { id: 'f6-aranha-ra', title: 'A Aranha e a Rã', segments: ['A aranha arranha a rã. A rã arranha a aranha. Nem a aranha arranha a rã, nem a rã arranha a aranha.'], proof: 'a aranha arranhada', proofHint: 'a aranha e o verbo arranhar', source: FOLK },
      { id: 'f6-quanto-tempo', title: 'Quanto Tempo o Tempo Tem', segments: ['O tempo perguntou ao tempo quanto tempo o tempo tem. O tempo respondeu que o tempo tem tanto tempo quanto o tempo tem.'], proof: 'o tempo tem tempo', proofHint: 'a palavra que mais se repete', source: FOLK },
      { id: 'f6-pinto-pipa', title: 'Pinto e Pipa', segments: ['O pinto pia, a pipa pinga. Pinga a pipa e o pinto pia. Quanto mais o pinto pia, mais a pipa pinga.'], proof: 'a pipa pia', proofHint: 'a pipa e o verbo piar', source: FOLK },
      { id: 'l7-paca-cara', title: 'A Paca Cara', segments: ['Quem a paca cara compra, paca cara pagará. Paca cara compra quem paca cara pagar.'], proof: 'a paca cara', proofHint: 'a paca e o verbo pagar', source: FOLK },
      { id: 'l7-bota-bote', title: 'A Bota e o Bote', segments: ['Bote a bota no bote e tire o pote do bote. Tire a bota do bote e bote o pote no bote.'], proof: 'a bota no pote', proofHint: 'a bota, o bote e o pote', source: FOLK },
    ],
  },
  {
    id: 8,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 8,
    ...ACT2_CHALLENGE,
    card: 'glitch',
    variants: [
      { id: 'l8-peito-pedro', title: 'O Peito do Pé do Pedro', segments: ['O peito do pé do Pedro é preto. Quem disser que o peito do pé do Pedro é preto tem o peito do pé mais preto que o do Pedro.'], proof: 'o pé preto do Pedro', proofHint: 'o Pedro e o pé preto', source: FOLK },
      { id: 'l8-sabia', title: 'O Sabiá e o Sábio', segments: ['O sabiá não sabia que o sábio sabia que o sabiá não sabia assobiar. Mas o sabiá sabia que o sábio sabia.'], proof: 'o sábio sabia assobiar', proofHint: 'o sabiá, o sábio e o verbo saber', source: FOLK },
      { id: 'l8-mafagafos', title: 'O Ninho de Mafagafos', segments: ['Num ninho de mafagafos há sete mafagafinhos. Quem os desmafagafizar bom desmafagafizador será.'], proof: 'os mafagafinhos do ninho', proofHint: 'os mafagafos e o ninho', source: FOLK },
      { id: 'l8-vaca-malhada', title: 'A Vaca Malhada', segments: ['A vaca malhada foi molhada por outra vaca molhada e malhada. A vaca molhada ficou malhada e a malhada ficou molhada.'], proof: 'a outra vaca malhada', proofHint: 'a vaca malhada e molhada', source: FOLK },
      { id: 'l8-casa-suja', title: 'Casa Suja, Chão Sujo', segments: ['Casa suja, chão sujo. Quem sujou o chão da casa? Foi o sujeito sujo que sujou a casa e o chão sujo da cozinha.'], proof: 'o sujeito da casa suja', proofHint: 'a casa, o chão e o verbo sujar', source: FOLK },
    ],
  },
  {
    id: 9,
    act: 2,
    kind: 'strawberry',
    rules: LOCKS,
    showPairCount: false,
    slots: 8,
    ...ACT2,
    card: 'strawberry',
    variants: [
      { id: 'f7-morango', title: 'O Morango', segments: ['strawberry, berry, straw, strawberry jam, berry pie, strawberry.'], proof: 'strawberry', proofHint: 'uma fruta famosa em inglês', source: ORIGINAL },
      { id: 'f7-frutinhas', title: 'As Frutinhas', segments: ['raspberry, blueberry, strawberry, cranberry, gooseberry, strawberry.'], proof: 'strawberry', proofHint: 'uma fruta famosa em inglês', source: ORIGINAL },
      { id: 'l9-milkshake', title: 'O Milkshake', segments: ['strawberry milk, berry shake, straw, strawberry cake, strawberry.'], proof: 'strawberry', proofHint: 'uma fruta famosa em inglês', source: ORIGINAL },
      { id: 'l9-torta', title: 'A Torta de Frutas', segments: ['blackberry pie, strawberry pie, berry tart, straw, strawberry.'], proof: 'strawberry', proofHint: 'uma fruta famosa em inglês', source: ORIGINAL },
      { id: 'l9-sorvete', title: 'O Sorvete', segments: ['strawberry ice cream, berry ice, strawberry, berry, straw hat.'], proof: 'strawberry', proofHint: 'uma fruta famosa em inglês', source: ORIGINAL },
    ],
  },
  // ---------------------------------------------------------------- Ato III · A era dos LLMs
  {
    id: 10,
    act: 3,
    kind: 'standard',
    rules: BYTES,
    showPairCount: false,
    slots: 10,
    ...ACT3,
    mechanic: 'accentBytes',
    card: 'gpt2',
    variants: [
      { id: 'f8-coracao-razao', title: 'Coração e Razão', segments: ['A canção do coração não é ilusão: é paixão, emoção, ação e razão. É canção, não é sermão.'], proof: 'a emoção da canção é paixão', proofHint: 'mais palavras terminadas em -ão', source: ORIGINAL },
      { id: 'f8-pao-capitao', title: 'O Pão do Capitão', segments: ['O cão do capitão comeu o pão, o feijão e o mamão. Então o capitão ficou sem pão e sem feijão.'], proof: 'o pão do cão', proofHint: 'palavras terminadas em -ão', source: ORIGINAL },
      { id: 'f8-sertao', title: 'Limão no Sertão', segments: ['No sertão, o peão pôs limão, mamão e melão no caminhão. Então o caminhão não andou no chão.'], proof: 'o melão do peão', proofHint: 'palavras terminadas em -ão', source: ORIGINAL },
      { id: 'l10-maca-manha', title: 'Maçã de Manhã', segments: ['A irmã da anã comeu maçã de manhã. A anã deu a lã para a irmã e a irmã deu a maçã para a anã.'], proof: 'a lã da irmã', proofHint: 'palavras com ã', source: ORIGINAL },
      { id: 'l10-cafe-ze', title: 'O Café do Zé', segments: ['O café do Zé é de pé: é café com fé. Até o bebê do Zé sabe que o café é do Zé.'], proof: 'o café da fé', proofHint: 'palavras com é', source: ORIGINAL },
    ],
  },
  {
    id: 11,
    act: 3,
    kind: 'corpus',
    rules: BYTES,
    showPairCount: false,
    slots: 12,
    ...ACT3,
    card: 'frozen',
    variants: [
      {
        id: 'f9-romantica',
        title: 'Biblioteca Romântica',
        segments: [
          'Minha terra tem palmeiras, onde canta o Sabiá;',
          'Oh! que saudades que tenho da aurora da minha vida,',
          'Verdes mares bravios de minha terra natal,',
        ],
        proof: 'Não permita Deus que eu morra, sem que eu volte para lá;', proofHint: 'outro verso da mesma época',
        source: 'Gonçalves Dias (Canção do Exílio), Casimiro de Abreu (Meus Oito Anos), José de Alencar (Iracema) (domínio público)',
      },
      {
        id: 'f9-machado',
        title: 'Biblioteca Machado',
        segments: [
          'Ao vencedor, as batatas!',
          'Olhos de cigana oblíqua e dissimulada.',
          'Não tive filhos, não transmiti a nenhuma criatura o legado da nossa miséria.',
        ],
        proof: 'Uma noite destas, vindo da cidade para o Engenho Novo,', proofHint: 'outra frase de Machado de Assis',
        source: 'Machado de Assis (Quincas Borba, Dom Casmurro, Memórias Póstumas de Brás Cubas) (domínio público)',
      },
      {
        id: 'f9-lusitana',
        title: 'Biblioteca Lusitana',
        segments: [
          'O poeta é um fingidor.',
          'Amor é fogo que arde sem se ver;',
          'Tudo vale a pena se a alma não é pequena.',
          'Navegar é preciso; viver não é preciso.',
        ],
        proof: 'Ó mar salgado, quanto do teu sal são lágrimas de Portugal!', proofHint: 'outro verso de Fernando Pessoa',
        source:
          'Fernando Pessoa (Autopsicografia, Mar Português e a frase antiga que ele cita, «Navegar é preciso»), Luís de Camões (domínio público)',
      },
      {
        id: 'l11-parnasiana',
        title: 'Biblioteca Parnasiana',
        segments: [
          'Ora (direis) ouvir estrelas! Certo perdeste o senso!',
          'Última flor do Lácio, inculta e bela,',
          'És, a um tempo, esplendor e sepultura:',
        ],
        proof: 'Amo-te assim, desconhecida e obscura,', proofHint: 'outro verso de Olavo Bilac',
        source: 'Olavo Bilac (Via Láctea, Língua Portuguesa) (domínio público)',
      },
      {
        id: 'l11-condoreira',
        title: 'Biblioteca Condoreira',
        segments: [
          'Auriverde pendão de minha terra,',
          'Era um sonho dantesco... o tombadilho',
          'Senhor Deus dos desgraçados!',
          'Dizei-me vós, Senhor Deus!',
        ],
        proof: 'Que a brisa do Brasil beija e balança,', proofHint: 'outro verso de Castro Alves',
        source: 'Castro Alves (O Navio Negreiro) (domínio público)',
      },
    ],
  },
  {
    id: 12,
    act: 3,
    kind: 'standard',
    rules: BYTES,
    showPairCount: false,
    slots: 10,
    ...ACT3_CHALLENGE,
    card: 'vocabsize',
    variants: [
      { id: 'l12-ditados-vovo', title: 'Ditados da Vovó', segments: ['Água mole em pedra dura tanto bate até que fura. Quem não tem cão caça com gato. De grão em grão a galinha enche o papo.'], proof: 'Quem com ferro fere com ferro será ferido.', proofHint: 'outro ditado popular', source: SAYINGS },
      { id: 'l12-quem-espera', title: 'Quem Espera Sempre Alcança', segments: ['Quem espera sempre alcança. Quem semeia vento colhe tempestade. Mais vale um pássaro na mão do que dois voando.'], proof: 'Quem tudo quer tudo perde.', proofHint: 'outro ditado que começa com quem', source: SAYINGS },
      { id: 'l12-previsao', title: 'Previsão do Tempo', segments: ['Previsão do tempo: manhã de sol, tarde de chuva e noite de trovão. Amanhã, sol de manhã, chuva à tarde e trovão à noite.'], proof: 'chuva de manhã e sol à tarde', proofHint: 'mais uma previsão do tempo', source: ORIGINAL },
      { id: 'l12-recado', title: 'Recado na Geladeira', segments: ['Mãe, fui à padaria comprar pão. Volto já. Depois vou à farmácia e à papelaria. Não esqueça: o pão é para o café.'], proof: 'fui à farmácia comprar pão', proofHint: 'mais um recado para a mãe', source: ORIGINAL },
      { id: 'l12-cardapio', title: 'Cardápio do Dia', segments: ['Cardápio de hoje: feijão, arroz, purê de batata, salada de alface, suco de limão e pudim de leite. Amanhã: feijão e purê.'], proof: 'suco de maçã e purê de batata', proofHint: 'mais pratos do cardápio', source: ORIGINAL },
    ],
  },
  {
    id: 13,
    act: 3,
    kind: 'boss',
    rules: BYTES,
    showPairCount: false,
    slots: 6,
    ...ACT3,
    frozenMerges: 1500,
    card: 'bias',
    variants: [
      {
        id: 'f10-marmota',
        title: 'A Marmota',
        segments: ['How much wood would a woodchuck chuck if a woodchuck could chuck wood?', 'otorrinolaringologista'],
        compare: { pt: 'Eu não sei o que fazer com a minha vida.', en: "I don't know what to do with my life." },
        source: BOSS_SOURCE,
      },
      {
        id: 'f10-pensador',
        title: 'O Pensador',
        segments: ['I think that the thing that they think is the thing that I think.', 'pneumoultramicroscopicossilicovulcanoconiótico'],
        compare: { pt: 'Ela disse que ia voltar para casa depois do jantar.', en: 'She said that she would go back home after dinner.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'f10-conchas',
        title: 'As Conchas do Mar',
        segments: ['She sells sea shells by the sea shore, and the shells she sells are sea shells.', 'desoxirribonucleico'],
        compare: { pt: 'O menino comeu o pão que a mãe fez de manhã.', en: 'The boy ate the bread that his mother made in the morning.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'l13-peter-piper',
        title: 'As Pimentas do Peter',
        segments: ['Peter Piper picked a peck of pickled peppers. A peck of pickled peppers Peter Piper picked.', 'inconstitucionalissimamente'],
        compare: { pt: 'Ninguém sabe o que aconteceu ontem.', en: 'Nobody knows what happened yesterday.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'l13-red-lorry',
        title: 'O Caminhão Vermelho',
        segments: ['Red lorry, yellow lorry, red lorry, yellow lorry.', 'paralelepípedo'],
        compare: { pt: 'Ela comprou um vestido azul na feira.', en: 'She bought a blue dress at the fair.' },
        source: BOSS_SOURCE,
      },
    ],
  },
  // ---------------------------------------------------------------- Ato IV · Além das letras
  {
    id: 14,
    act: 4,
    kind: 'standard',
    rules: DIGITS,
    showPairCount: false,
    slots: 7,
    ...ACT4,
    mechanic: 'digits',
    card: 'numbers',
    variants: [
      { id: 'l14-mil-dez-mil', title: 'Mil, Dez Mil, Cem Mil', segments: ['Em 2000 éramos 100, em 2010 éramos 1000 e em 2020 éramos 10000.'], proof: 'em 2030 seremos 100000', proofHint: 'mais anos e números redondos', source: ORIGINAL },
      { id: 'l14-placar', title: 'Placar Apertado', segments: ['O placar foi 100 a 99, depois 200 a 199 e no fim 300 a 299. Que jogo!'], proof: 'o placar foi 400 a 399', proofHint: 'mais um placar apertado', source: ORIGINAL },
      { id: 'l14-quanto-custa', title: 'Quanto Custa', segments: ['O lanche custa 150, o suco custa 50, o combo custa 250 e a pizza custa 500.'], proof: 'o bolo custa 550', proofHint: 'mais um preço', source: ORIGINAL },
      { id: 'l14-ligue-ja', title: 'Ligue Já', segments: ['Ligue 1234-5678 ou 1234-8765. Se não atender, ligue 5678-1234.'], proof: 'ligue 5678-8765', proofHint: 'mais números de telefone', source: ORIGINAL },
      { id: 'l14-ovelhas', title: 'Contando Ovelhas', segments: ['Contei 10, 20 e 30 ovelhas. Depois contei 100, 200 e 300 ovelhas e dormi.'], proof: 'contei 400 ovelhas', proofHint: 'mais ovelhas', source: ORIGINAL },
    ],
  },
  {
    id: 15,
    act: 4,
    kind: 'standard',
    rules: EMOJI,
    showPairCount: false,
    slots: 10,
    ...ACT4,
    mechanic: 'multibyte',
    card: 'emoji',
    variants: [
      { id: 'l15-pizza', title: 'Noite da Pizza', segments: ['pizza 🍕 pizza 🍕 pizza 🍕 e mais pizza 🍕🍕'], proof: 'mais 🍕 pizza', proofHint: 'mais pizza', source: ORIGINAL },
      { id: 'l15-lua', title: 'Viagem à Lua', segments: ['foguete 🚀 lua 🌙 foguete 🚀 estrela ⭐ lua 🌙 foguete 🚀'], proof: 'lua 🌙 foguete 🚀', proofHint: 'a lua e o foguete', source: ORIGINAL },
      { id: 'l15-arigato', title: 'Obrigado em Japonês', segments: ['obrigado ありがとう, muito obrigado, ありがとう, obrigado por tudo, ありがとう'], proof: 'muito obrigado ありがとう', proofHint: 'obrigado em japonês', source: ORIGINAL },
      { id: 'l15-risada', title: 'Risada no Grupo', segments: ['kkkk 😂 rsrs 😂😂 kkkk 😂 hahaha 😂😂😂'], proof: 'rsrs 😂 kkkk', proofHint: 'mais risadas', source: ORIGINAL },
      { id: 'l15-gol', title: 'Gol de Placa', segments: ['gol ⚽ gol ⚽ golaço ⚽⚽ e mais um gol ⚽'], proof: 'golaço ⚽ gol', proofHint: 'mais gols', source: ORIGINAL },
    ],
  },
  {
    id: 16,
    act: 4,
    kind: 'standard',
    rules: FINAL,
    showPairCount: false,
    slots: 12,
    ...ACT4_FINAL,
    card: 'after',
    variants: [
      { id: 'l16-morango', title: 'O Morango de 2024', segments: ['Em 2024, o modelo contou 2 erres em strawberry 🍓. Em 2025, contou 3 🍓🍓🍓. Até que enfim!'], proof: 'em 2026 contou 3 erres 🍓', proofHint: 'o morango e os anos', source: ORIGINAL },
      { id: 'l16-futebol', title: 'Domingo de Futebol', segments: ['No jogo das 15h, o placar foi 2 a 2 ⚽⚽. No jogo das 17h, foi 3 a 3 ⚽⚽⚽. Que domingo de futebol!'], proof: 'no jogo das 19h foi 1 a 1 ⚽', proofHint: 'mais um jogo de domingo', source: ORIGINAL },
      { id: 'l16-aniversario', title: 'Semana de Aniversários', segments: ['Hoje a Ana faz 15 anos 🎂! Ontem o João fez 16 🎂 e amanhã a Bia faz 15 🎂. Três bolos em três dias!'], proof: 'a Bia faz 16 anos 🎂', proofHint: 'mais um aniversário', source: ORIGINAL },
      { id: 'l16-mercado', title: 'Lista do Mercado', segments: ['Lista do mercado: 12 ovos 🥚, 2 litros de leite 🥛, 1 pão 🍞 e mais 12 ovos 🥚 para o bolo de domingo.'], proof: 'mais 2 litros de leite 🥛', proofHint: 'mais itens da lista', source: ORIGINAL },
      { id: 'l16-onibus', title: 'Horário do Ônibus', segments: ['O ônibus 🚌 sai às 7h e chega às 11h. O próximo ônibus 🚌 sai às 13h e chega às 17h. São 4 horas de viagem.'], proof: 'o ônibus 🚌 das 19h chega às 23h', proofHint: 'mais um horário de ônibus', source: ORIGINAL },
    ],
  },
];
