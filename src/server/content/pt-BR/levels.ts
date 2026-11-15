import 'server-only';
import type { LevelDef } from '../types';

const FOLK = 'Trava-língua do folclore brasileiro (tradição oral)';
const ORIGINAL = 'Texto original do TokenCrunch';

const ACT1 = { windowFactor: 0.45, compactFactor: 0.5, proofSlack: 2, useBeam: false } as const;
const ACT2 = { windowFactor: 0.32, compactFactor: 0.3, proofSlack: 1, useBeam: true } as const;
const ACT3 = { windowFactor: 0.22, compactFactor: 0, proofSlack: 1, useBeam: true } as const;

const CHARS = { locks: false, byteLevel: false };
const LOCKS = { locks: true, byteLevel: false };
const BYTES = { locks: true, byteLevel: true };

/**
 * Textos escolhidos pelo "perfil de combos" medido (npm run tune), não pela fama.
 * Regra: todo texto de terceiros é de domínio público confirmado.
 */
export const LEVELS_PT_BR: LevelDef[] = [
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
    ],
  },
  {
    id: 4,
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
    ],
  },
  {
    id: 5,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 8,
    ...ACT2,
    card: 'sennrich',
    variants: [
      { id: 'f5-papa-papao', title: 'O Papa Papão', segments: ['Se o Papa papasse papa, se o Papa papasse pão, se o Papa tudo papasse, seria um Papa papão.'], proof: 'o papa do Papa', proofHint: 'papa com e sem maiúscula', source: FOLK },
      { id: 'f5-rosa-da-rosa', title: 'A Rosa da Rosa', segments: ['A Rosa deu uma rosa à Rosinha, e a rosa da Rosa é mais rosa que a rosa da Rosinha.'], proof: 'a rosa de Rosa', proofHint: 'rosa com e sem maiúscula', source: ORIGINAL },
    ],
  },
  {
    id: 6,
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
    ],
  },
  {
    id: 7,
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
    ],
  },
  {
    id: 8,
    act: 3,
    kind: 'standard',
    rules: BYTES,
    showPairCount: false,
    slots: 10,
    ...ACT3,
    card: 'gpt2',
    variants: [
      { id: 'f8-coracao-razao', title: 'Coração e Razão', segments: ['A canção do coração não é ilusão: é paixão, emoção, ação e razão. É canção, não é sermão.'], proof: 'a emoção da canção é paixão', proofHint: 'mais palavras terminadas em -ão', source: ORIGINAL },
      { id: 'f8-pao-capitao', title: 'O Pão do Capitão', segments: ['O cão do capitão comeu o pão, o feijão e o mamão. Então o capitão ficou sem pão e sem feijão.'], proof: 'o pão do cão', proofHint: 'palavras terminadas em -ão', source: ORIGINAL },
      { id: 'f8-sertao', title: 'Limão no Sertão', segments: ['No sertão, o peão pôs limão, mamão e melão no caminhão. Então o caminhão não andou no chão.'], proof: 'o melão do peão', proofHint: 'palavras terminadas em -ão', source: ORIGINAL },
    ],
  },
  {
    id: 9,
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
    ],
  },
  {
    id: 10,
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
        source: 'Trava-língua tradicional em inglês; palavra do dicionário',
      },
      {
        id: 'f10-pensador',
        title: 'O Pensador',
        segments: ['I think that the thing that they think is the thing that I think.', 'pneumoultramicroscopicossilicovulcanoconiótico'],
        compare: { pt: 'Ela disse que ia voltar para casa depois do jantar.', en: 'She said that she would go back home after dinner.' },
        source: 'Trava-língua tradicional em inglês; palavra do dicionário',
      },
      {
        id: 'f10-conchas',
        title: 'As Conchas do Mar',
        segments: ['She sells sea shells by the sea shore, and the shells she sells are sea shells.', 'desoxirribonucleico'],
        compare: { pt: 'O menino comeu o pão que a mãe fez de manhã.', en: 'The boy ate the bread that his mother made in the morning.' },
        source: 'Trava-língua tradicional em inglês; palavra do dicionário',
      },
    ],
  },
];
