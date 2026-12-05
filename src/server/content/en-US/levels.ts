import 'server-only';
import type { LevelDef } from '../types';

const FOLK = 'Traditional English tongue twister (oral tradition, public domain)';
const SAYINGS = 'Traditional English sayings (oral tradition)';
const ORIGINAL = 'Original TokenCrunch text';
const BOSS_SOURCE = 'Brazilian folk tongue twister (oral tradition); dictionary word';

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
 * English edition: same layout and mechanics as pt-BR, with its own texts.
 * Texts are picked by the measured combo profile (npm run tune -- en-US).
 * Rule: every third-party text is confirmed public domain.
 * The boss is inverted: a frozen English vocabulary reads Portuguese.
 */
export const LEVELS_EN_US: LevelDef[] = [
  // ---------------------------------------------------------------- Act I · The algorithm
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
      { id: 'e1-rain-train', title: 'Rain on the Train', segments: ['rain train brain rain'], proof: 'grain drain', proofHint: 'more words ending in -ain', source: ORIGINAL },
      { id: 'e1-light-night', title: 'Light at Night', segments: ['light night right light'], proof: 'bright fight', proofHint: 'more words ending in -ight', source: ORIGINAL },
      { id: 'e1-mellow-yellow', title: 'Mellow Yellow', segments: ['mellow yellow fellow mellow'], proof: 'hello fellow', proofHint: 'more words ending in -ellow', source: ORIGINAL },
      { id: 'e1-tickle-pickle', title: 'Tickle a Pickle', segments: ['tickle pickle sickle tickle'], proof: 'fickle pickle', proofHint: 'more words ending in -ickle', source: ORIGINAL },
      { id: 'e1-kitten-mitten', title: 'Kitten in a Mitten', segments: ['kitten mitten bitten kitten'], proof: 'smitten kitten', proofHint: 'more words ending in -itten', source: ORIGINAL },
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
      { id: 'e2-singing-talking', title: 'Singing and Talking', segments: ['singing talking thinking walking'], proof: 'jumping playing dreaming', proofHint: 'more verbs ending in -ing', source: ORIGINAL },
      { id: 'e2-jumped-walked', title: 'Jumped and Walked', segments: ['jumped walked talked parked'], proof: 'cooked looked asked', proofHint: 'more verbs ending in -ed', source: ORIGINAL },
      { id: 'e2-nation-station', title: 'Nation Station', segments: ['nation station motion lotion'], proof: 'potion action', proofHint: 'more words ending in -tion', source: ORIGINAL },
      { id: 'e2-kindness-darkness', title: 'Kindness and Darkness', segments: ['kindness darkness sadness illness'], proof: 'goodness madness', proofHint: 'more words ending in -ness', source: ORIGINAL },
      { id: 'e2-helpful-careful', title: 'Helpful and Careful', segments: ['helpful careful thankful playful'], proof: 'hopeful joyful', proofHint: 'more words ending in -ful', source: ORIGINAL },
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
      { id: 'e3-cat-hat-bat', title: 'The Cat, the Hat, the Bat', segments: ['the cat, the hat, the bat and the mat of the cat'], proof: 'the hat of the bat', proofHint: 'the same animals and things', source: ORIGINAL },
      { id: 'e3-cake-lake', title: 'The Cake by the Lake', segments: ['the cake, the lake, the rake and the snake of the lake'], proof: 'the snake of the cake', proofHint: 'words ending in -ake', source: ORIGINAL },
      { id: 'e3-dog-frog', title: 'The Dog and the Frog', segments: ['the dog, the frog, the log and the fog of the frog'], proof: 'the log of the dog', proofHint: 'words ending in -og', source: ORIGINAL },
      { id: 'e3-king-ring', title: 'The King and the Ring', segments: ['the king, the ring, the wing and the string of the king'], proof: 'the ring of the king', proofHint: 'words ending in -ing', source: ORIGINAL },
      { id: 'e3-bear-pear', title: 'The Bear and the Pear', segments: ['the bear, the pear, the chair and the hair of the bear'], proof: 'the pear of the bear', proofHint: 'words that rhyme with bear', source: ORIGINAL },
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
      { id: 'e4-who-jumped', title: 'Who Jumped, Who Walked', segments: ['The cat jumped, the dog walked, the duck quacked and the frog hopped. Then they all walked back home.'], proof: 'the duck walked and jumped', proofHint: 'animals and verbs ending in -ed', source: ORIGINAL },
      { id: 'e4-garden-party', title: 'Party in the Garden', segments: ['The girl was singing, the boy was dancing and the baby was laughing in the garden of the yellow house.'], proof: 'the baby was singing and dancing', proofHint: 'verbs ending in -ing', source: ORIGINAL },
      { id: 'e4-baker', title: 'Tea with the Baker', segments: ['The baker, the farmer and the teacher had tea with the painter, the singer and the writer.'], proof: 'the farmer and the baker', proofHint: 'jobs ending in -er', source: ORIGINAL },
      { id: 'e4-softly', title: 'Softly and Slowly', segments: ['She walked slowly, talked softly, smiled sweetly and danced lightly around the friendly room.'], proof: 'she smiled softly and slowly', proofHint: 'words ending in -ly', source: ORIGINAL },
      { id: 'e4-imagination', title: 'Imagination Nation', segments: ['The nation needs education, imagination, motivation and a lot of celebration and creation.'], proof: 'the nation of imagination', proofHint: 'words ending in -tion', source: ORIGINAL },
    ],
  },
  // ---------------------------------------------------------------- Act II · Tongue twisters
  {
    id: 5,
    act: 2,
    kind: 'standard',
    rules: LOCKS,
    showPairCount: false,
    slots: 7,
    ...ACT2,
    variants: [
      { id: 'e5-fuzzy-wuzzy', title: 'Fuzzy Wuzzy', segments: ['Fuzzy Wuzzy was a bear. Fuzzy Wuzzy had no hair. Fuzzy Wuzzy was not fuzzy, was he?'], proof: 'a fuzzy bear', proofHint: 'the bear in a new sentence', source: FOLK },
      { id: 'e5-ice-cream', title: 'I Scream, You Scream', segments: ['I scream, you scream, we all scream for ice cream. You scream, I scream, we all scream for cream.'], proof: 'we scream for ice', proofHint: 'the same words in a new order', source: FOLK },
      { id: 'e5-black-bug', title: 'The Big Black Bug', segments: ['A big black bug bit a big black bear, and the big black bear bled black blood.'], proof: 'a black bear bit a bug', proofHint: 'the bug and the bear', source: FOLK },
      { id: 'e5-fresh-fish', title: 'Fresh Fried Fish', segments: ['Fresh fried fish, fish fresh fried, fried fish fresh, fish fried fresh.'], proof: 'the fish was fried fresh', proofHint: 'the fish in a new sentence', source: FOLK },
      { id: 'e5-witches', title: 'Two Witches', segments: ['If two witches were watching two watches, which witch would watch which watch?'], proof: 'which witch watches', proofHint: 'the witches and the watches', source: FOLK },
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
      { id: 'e6-will-will', title: "Will's Will", segments: ["Will will Will will Will Will's will? Will said Will will, so Will will will Will's will."], proof: "Will said that the will is Will's", proofHint: 'will with and without a capital letter', source: ORIGINAL },
      { id: 'e6-bill-bill', title: "Bill's Bill", segments: ["Bill will bill Bill, and Bill will pay the bill. Will Bill bill Bill for Bill's bill?"], proof: "the bill of Bill", proofHint: 'bill with and without a capital letter', source: ORIGINAL },
      { id: 'e6-rose-rose', title: 'Rose and the Rose', segments: ['Rose rose, and Rose gave Rose a rose. Now Rose has a rose, and Rose gave a rose to Rose.'], proof: 'a rose for Rose', proofHint: 'rose with and without a capital letter', source: ORIGINAL },
      { id: 'e6-mark-mark', title: "Mark's Mark", segments: ['Mark made a mark. The mark Mark made was a mark Mark liked, so Mark marked the mark.'], proof: "the mark of Mark", proofHint: 'mark with and without a capital letter', source: ORIGINAL },
      { id: 'e6-hope-hope', title: 'Hope Has Hope', segments: ['Hope has hope. Hope hopes that the hope of Hope is the hope of all, and Hope is all hope.'], proof: 'the hope of Hope', proofHint: 'hope with and without a capital letter', source: ORIGINAL },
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
      { id: 'e7-peter-piper', title: 'Peter Piper', segments: ['Peter Piper picked a peck of pickled peppers. A peck of pickled peppers Peter Piper picked.'], proof: 'pickled peppers', proofHint: 'the peppers in a new sentence', source: FOLK },
      { id: 'e7-sea-shells', title: 'Sea Shells', segments: ['She sells sea shells by the sea shore, and the shells she sells are sea shells, for sure.'], proof: 'she sells shells', proofHint: 'the shells and the verb sell', source: FOLK },
      { id: 'e7-woodchuck', title: 'The Woodchuck', segments: ['How much wood would a woodchuck chuck if a woodchuck could chuck wood?'], proof: 'a woodchuck would chuck', proofHint: 'the woodchuck and the wood', source: FOLK },
      { id: 'e7-thought', title: 'A Thought I Thought', segments: ["I thought a thought, but the thought I thought was not the thought I thought I thought."], proof: 'the thought I thought', proofHint: 'the word that repeats the most', source: FOLK },
      { id: 'e7-canner', title: 'The Canner', segments: ['Can you can a can as a canner can can a can? A canner can can a can as a canner can.'], proof: 'a canner can can', proofHint: 'the can and the canner', source: FOLK },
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
      { id: 'e8-weather', title: 'Whatever the Weather', segments: ["Whether the weather be fine, or whether the weather be not, we'll weather the weather, whatever the weather, whether we like it or not."], proof: 'whatever the weather', proofHint: 'the weather and whether', source: FOLK },
      { id: 'e8-betty-botter', title: 'Betty Botter', segments: ['Betty Botter bought some butter, but she said the butter is bitter. If I put it in my batter, it will make my batter bitter.'], proof: 'better butter', proofHint: 'the butter and the batter', source: 'Carolyn Wells (1899), public domain' },
      { id: 'e8-susie', title: 'Susie in the Shoeshine Shop', segments: ['I saw Susie sitting in a shoeshine shop. Where she sits she shines, and where she shines she sits.'], proof: 'Susie sits and shines', proofHint: 'Susie and the shop', source: FOLK },
      { id: 'e8-swan', title: 'Swan Swam', segments: ['Swan swam over the sea. Swim, swan, swim! Swan swam back again. Well swum, swan! Swan swam over the sea again.'], proof: 'swim swan swim', proofHint: 'the swan and the verb swim', source: FOLK },
      { id: 'e8-denise', title: 'Denise and the Fleas', segments: ['Denise sees the fleece, Denise sees the fleas. At least Denise could sneeze and feed and freeze the fleas.'], proof: 'Denise sees the fleas', proofHint: 'Denise and the fleas', source: FOLK },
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
      { id: 'e9-strawberry', title: 'The Strawberry', segments: ['strawberry, berry, straw, strawberry jam, berry pie, strawberry.'], proof: 'strawberry', proofHint: 'a famous fruit', source: ORIGINAL },
      { id: 'e9-berries', title: 'The Berries', segments: ['raspberry, blueberry, strawberry, cranberry, gooseberry, strawberry.'], proof: 'strawberry', proofHint: 'a famous fruit', source: ORIGINAL },
      { id: 'e9-milkshake', title: 'The Milkshake', segments: ['strawberry milk, berry shake, straw, strawberry cake, strawberry.'], proof: 'strawberry', proofHint: 'a famous fruit', source: ORIGINAL },
      { id: 'e9-fruit-pie', title: 'The Fruit Pie', segments: ['blackberry pie, strawberry pie, berry tart, straw, strawberry.'], proof: 'strawberry', proofHint: 'a famous fruit', source: ORIGINAL },
      { id: 'e9-ice-cream', title: 'The Ice Cream', segments: ['strawberry ice cream, berry ice, strawberry, berry, straw hat.'], proof: 'strawberry', proofHint: 'a famous fruit', source: ORIGINAL },
    ],
  },
  // ---------------------------------------------------------------- Act III · The age of LLMs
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
      { id: 'e10-cafe-fiance', title: 'The Fiancé at the Café', segments: ['At the café, the fiancé ate a soufflé, a purée and a sauté. The café was a cliché, but the fiancé said olé.'], proof: 'the fiancé at the café', proofHint: 'more words with é', source: ORIGINAL },
      { id: 'e10-pinata', title: 'The Piñata', segments: ['The piñata at the party was for the niño and the niña. Señor Muñoz made the piñata and the niño broke the piñata.'], proof: 'the niña and the piñata', proofHint: 'words with ñ', source: ORIGINAL },
      { id: 'e10-resume', title: 'Résumé of a Fiancée', segments: ['Her résumé said: café owner, ballet dancer, soufflé champion. The fiancée sent the résumé to the café.'], proof: 'the résumé of the fiancée', proofHint: 'more words with é', source: ORIGINAL },
      { id: 'e10-deja-vu', title: 'Déjà Vu', segments: ['Déjà vu: the décor of the café, the entrée, the purée and the soufflé. Déjà vu at the café again.'], proof: 'the entrée at the café', proofHint: 'more words with é', source: ORIGINAL },
      { id: 'e10-jalapeno', title: 'Jalapeño Mañana', segments: ['Mañana the señor will add a jalapeño to the piña colada. The señora says no jalapeño mañana.'], proof: 'no piña mañana', proofHint: 'words with ñ', source: ORIGINAL },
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
        id: 'e11-shakespeare',
        title: 'The Shakespeare Shelf',
        segments: ['To be, or not to be, that is the question:', "All the world's a stage,", "Shall I compare thee to a summer's day?"],
        proof: 'Now is the winter of our discontent', proofHint: 'another line by Shakespeare',
        source: 'William Shakespeare (Hamlet, As You Like It, Sonnet 18, Richard III) (public domain)',
      },
      {
        id: 'e11-victorian',
        title: 'The Novel Shelf',
        segments: ['It was the best of times, it was the worst of times,', 'It is a truth universally acknowledged,', 'Please, sir, I want some more.'],
        proof: 'It was the age of wisdom, it was the age of foolishness,', proofHint: 'another line by Dickens',
        source: 'Charles Dickens (A Tale of Two Cities, Oliver Twist), Jane Austen (Pride and Prejudice) (public domain)',
      },
      {
        id: 'e11-poe',
        title: 'The Poe Shelf',
        segments: ['Once upon a midnight dreary, while I pondered, weak and weary,', 'Quoth the Raven, Nevermore.', 'All that we see or seem is but a dream within a dream.'],
        proof: 'Deep into that darkness peering, long I stood there wondering,', proofHint: 'another line by Edgar Allan Poe',
        source: 'Edgar Allan Poe (The Raven, A Dream Within a Dream) (public domain)',
      },
      {
        id: 'e11-dickinson',
        title: 'The Dickinson Shelf',
        segments: ['Hope is the thing with feathers', 'Because I could not stop for Death,', "I'm nobody! Who are you?"],
        proof: 'Are you nobody, too?', proofHint: 'another line by Emily Dickinson',
        source: 'Emily Dickinson (poems first published in the 1890s) (public domain)',
      },
      {
        id: 'e11-romantic',
        title: 'The Romantic Shelf',
        segments: ['I wandered lonely as a cloud', 'Tyger Tyger, burning bright,', 'In the forests of the night;'],
        proof: "That floats on high o'er vales and hills,", proofHint: 'another line by William Wordsworth',
        source: 'William Wordsworth (I Wandered Lonely as a Cloud), William Blake (The Tyger) (public domain)',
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
      { id: 'e12-grandma', title: "Grandma's Sayings", segments: ['An apple a day keeps the doctor away. The early bird catches the worm. A stitch in time saves nine. Practice makes perfect.'], proof: 'Actions speak louder than words.', proofHint: 'another old saying', source: SAYINGS },
      { id: 'e12-better', title: 'Better Late Than Never', segments: ['Better late than never. Better safe than sorry. Two heads are better than one. A bird in the hand is better than two in the bush.'], proof: 'Better safe than late.', proofHint: 'another saying with better', source: SAYINGS },
      { id: 'e12-weather', title: 'Weather Report', segments: ['Weather report: sunny morning, rainy afternoon and stormy night. Tomorrow, rainy morning, sunny afternoon and stormy night.'], proof: 'stormy morning and sunny night', proofHint: 'another weather report', source: ORIGINAL },
      { id: 'e12-fridge', title: 'Note on the Fridge', segments: ["Mom, I went to the bakery to buy bread. Back soon. Then I'm going to the pharmacy and the library. The bread is for breakfast."], proof: 'I went to the library to buy bread', proofHint: 'another note for Mom', source: ORIGINAL },
      { id: 'e12-cafe-menu', title: 'Café Menu', segments: ["Today's menu: café au lait, crème brûlée, purée, soufflé and a crêpe. Tomorrow: café au lait, crêpe, purée and soufflé."], proof: 'a soufflé and a crêpe', proofHint: 'more dishes from the menu', source: ORIGINAL },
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
        id: 'e13-pope',
        title: 'If the Pope Ate Pap',
        segments: ['Se o Papa papasse papa, se o Papa papasse pão, se o Papa tudo papasse, seria um Papa papão.', 'incomprehensibilities'],
        compare: { pt: 'Eu não sei o que fazer com a minha vida.', en: "I don't know what to do with my life." },
        source: BOSS_SOURCE,
      },
      {
        id: 'e13-sad-tigers',
        title: 'Three Sad Tigers',
        segments: ['Três pratos de trigo para três tigres tristes. Três tigres tristes para três pratos de trigo.', 'uncharacteristically'],
        compare: { pt: 'Ela disse que ia voltar para casa depois do jantar.', en: 'She said that she would go back home after dinner.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'e13-thrush',
        title: 'The Thrush and the Sage',
        segments: ['O sabiá não sabia que o sábio sabia que o sabiá não sabia assobiar.', 'counterrevolutionaries'],
        compare: { pt: 'O menino comeu o pão que a mãe fez de manhã.', en: 'The boy ate the bread that his mother made in the morning.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'e13-spider',
        title: 'The Spider and the Frog',
        segments: ['A aranha arranha a rã. A rã arranha a aranha. Nem a aranha arranha a rã, nem a rã arranha a aranha.', 'misunderstanding'],
        compare: { pt: 'Ninguém sabe o que aconteceu ontem.', en: 'Nobody knows what happened yesterday.' },
        source: BOSS_SOURCE,
      },
      {
        id: 'e13-time',
        title: 'How Much Time Time Has',
        segments: ['O tempo perguntou ao tempo quanto tempo o tempo tem. O tempo respondeu: o tempo tem tempo.', 'extraordinarily'],
        compare: { pt: 'Ela comprou um vestido azul na feira.', en: 'She bought a blue dress at the fair.' },
        source: BOSS_SOURCE,
      },
    ],
  },
  // ---------------------------------------------------------------- Act IV · Beyond letters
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
      { id: 'e14-thousands', title: 'A Thousand, Ten Thousand', segments: ['In 2000 we were 100, in 2010 we were 1000 and in 2020 we were 10000.'], proof: 'in 2030 we will be 100000', proofHint: 'more years and round numbers', source: ORIGINAL },
      { id: 'e14-close-game', title: 'A Close Game', segments: ['The score was 100 to 99, then 200 to 199 and in the end 300 to 299. What a game!'], proof: 'the score was 400 to 399', proofHint: 'another close score', source: ORIGINAL },
      { id: 'e14-price-list', title: 'Price List', segments: ['The burger costs 150, the juice costs 50, the combo costs 250 and the pizza costs 500.'], proof: 'the cake costs 550', proofHint: 'another price', source: ORIGINAL },
      { id: 'e14-call-now', title: 'Call Now', segments: ['Call 1234-5678 or 1234-8765. If no one answers, call 5678-1234.'], proof: 'call 5678-8765', proofHint: 'more phone numbers', source: ORIGINAL },
      { id: 'e14-sheep', title: 'Counting Sheep', segments: ['I counted 10, 20 and 30 sheep. Then I counted 100, 200 and 300 sheep and fell asleep.'], proof: 'I counted 400 sheep', proofHint: 'more sheep', source: ORIGINAL },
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
      { id: 'e15-pizza', title: 'Pizza Night', segments: ['pizza 🍕 pizza 🍕 pizza 🍕 and more pizza 🍕🍕'], proof: 'more 🍕 pizza', proofHint: 'more pizza', source: ORIGINAL },
      { id: 'e15-moon', title: 'Trip to the Moon', segments: ['rocket 🚀 moon 🌙 rocket 🚀 star ⭐ moon 🌙 rocket 🚀'], proof: 'moon 🌙 rocket 🚀', proofHint: 'the moon and the rocket', source: ORIGINAL },
      { id: 'e15-arigato', title: 'Thank You in Japanese', segments: ['thank you ありがとう, thanks a lot, ありがとう, thank you for everything, ありがとう'], proof: 'thanks a lot ありがとう', proofHint: 'thank you in Japanese', source: ORIGINAL },
      { id: 'e15-lol', title: 'LOL in the Group Chat', segments: ['lol 😂 haha 😂😂 lol 😂 hahaha 😂😂😂'], proof: 'haha 😂 lol', proofHint: 'more laughing', source: ORIGINAL },
      { id: 'e15-goal', title: 'What a Goal', segments: ['goal ⚽ goal ⚽ what a goal ⚽⚽ and one more goal ⚽'], proof: 'what a goal ⚽ goal', proofHint: 'more goals', source: ORIGINAL },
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
      { id: 'e16-strawberry', title: 'The 2024 Strawberry', segments: ["In 2024, the model counted 2 r's in strawberry 🍓. In 2025, it counted 3 🍓🍓🍓. Finally!"], proof: "in 2026 it counted 3 r's 🍓", proofHint: 'the strawberry and the years', source: ORIGINAL },
      { id: 'e16-soccer', title: 'Sunday Soccer', segments: ['At the 3pm game, the score was 2 to 2 ⚽⚽. At the 5pm game, it was 3 to 3 ⚽⚽⚽. What a Sunday of soccer!'], proof: 'at the 7pm game it was 1 to 1 ⚽', proofHint: 'another Sunday game', source: ORIGINAL },
      { id: 'e16-birthdays', title: 'Birthday Week', segments: ['Today Amy turns 15 🎂! Yesterday Jake turned 16 🎂 and tomorrow Mia turns 15 🎂. Three cakes in three days!'], proof: 'Mia turns 16 🎂', proofHint: 'another birthday', source: ORIGINAL },
      { id: 'e16-shopping', title: 'Shopping List', segments: ['Shopping list: 12 eggs 🥚, 2 liters of milk 🥛, 1 bread 🍞 and 12 more eggs 🥚 for the Sunday cake.'], proof: '2 more liters of milk 🥛', proofHint: 'more things on the list', source: ORIGINAL },
      { id: 'e16-bus', title: 'Bus Schedule', segments: ["The bus 🚌 leaves at 7am and arrives at 11am. The next bus 🚌 leaves at 1pm and arrives at 5pm. That's 4 hours."], proof: 'the 7pm bus 🚌 arrives at 11pm', proofHint: 'another bus time', source: ORIGINAL },
    ],
  },
];
