/**
 * The fonts and emoji that `bun run assets:sync` downloads into the asset library.
 * Every font is under the SIL Open Font License 1.1, from the google/fonts repository.
 * The emoji are Noto Emoji SVG files; the noto-emoji README says its image resources are under the Apache License 2.0.
 */

export interface BundledFont {
  id: string;
  family: string;
  role: 'display' | 'body' | 'hand' | 'comic';
  /** Path in https://github.com/google/fonts. */
  repoPath: string;
  tags: string[];
}

export const BUNDLED_FONTS: BundledFont[] = [
  { id: 'font-bangers', family: 'Bangers', role: 'comic', repoPath: 'ofl/bangers/Bangers-Regular.ttf', tags: ['comic', 'loud', 'title'] },
  { id: 'font-lilita-one', family: 'Lilita One', role: 'display', repoPath: 'ofl/lilitaone/LilitaOne-Regular.ttf', tags: ['playful', 'bold', 'title'] },
  { id: 'font-anton', family: 'Anton', role: 'display', repoPath: 'ofl/anton/Anton-Regular.ttf', tags: ['condensed', 'bold', 'title'] },
  { id: 'font-bebas-neue', family: 'Bebas Neue', role: 'display', repoPath: 'ofl/bebasneue/BebasNeue-Regular.ttf', tags: ['condensed', 'clean', 'title'] },
  {
    id: 'font-atkinson-hyperlegible',
    family: 'Atkinson Hyperlegible',
    role: 'body',
    repoPath: 'ofl/atkinsonhyperlegible/AtkinsonHyperlegible-Bold.ttf',
    tags: ['readable', 'caption', 'label'],
  },
  { id: 'font-patrick-hand', family: 'Patrick Hand', role: 'hand', repoPath: 'ofl/patrickhand/PatrickHand-Regular.ttf', tags: ['handwritten', 'note'] },
  { id: 'font-comic-neue', family: 'Comic Neue', role: 'comic', repoPath: 'ofl/comicneue/ComicNeue-Bold.ttf', tags: ['comic', 'bubble', 'friendly'] },
];

export interface BundledEmoji {
  char: string;
  name: string;
  tags: string[];
}

/** A short list of emoji that fit science videos. Add entries here and run the sync again to add more. */
export const BUNDLED_EMOJI: BundledEmoji[] = [
  { char: '🧪', name: 'test tube', tags: ['science', 'lab', 'chemistry', 'experiment'] },
  { char: '🔬', name: 'microscope', tags: ['science', 'lab', 'biology', 'small'] },
  { char: '🔭', name: 'telescope', tags: ['science', 'space', 'astronomy'] },
  { char: '🧬', name: 'dna', tags: ['science', 'biology', 'genetics'] },
  { char: '🦠', name: 'microbe', tags: ['biology', 'bacteria', 'virus', 'small'] },
  { char: '🧫', name: 'petri dish', tags: ['science', 'lab', 'biology'] },
  { char: '⚗️', name: 'alembic', tags: ['science', 'chemistry'] },
  { char: '🧲', name: 'magnet', tags: ['physics', 'magnetism'] },
  { char: '⚡', name: 'lightning', tags: ['energy', 'electricity', 'fast', 'wow'] },
  { char: '🔥', name: 'fire', tags: ['heat', 'hot', 'wow'] },
  { char: '❄️', name: 'snowflake', tags: ['cold', 'ice', 'winter'] },
  { char: '💧', name: 'droplet', tags: ['water', 'liquid'] },
  { char: '🌍', name: 'globe', tags: ['earth', 'planet', 'world'] },
  { char: '🌙', name: 'crescent moon', tags: ['moon', 'night', 'space'] },
  { char: '☀️', name: 'sun', tags: ['sun', 'day', 'space', 'heat'] },
  { char: '🪐', name: 'ringed planet', tags: ['space', 'planet', 'saturn'] },
  { char: '🚀', name: 'rocket', tags: ['space', 'fast', 'launch'] },
  { char: '🌱', name: 'seedling', tags: ['plant', 'growth', 'nature'] },
  { char: '🍄', name: 'mushroom', tags: ['fungus', 'nature'] },
  { char: '🐌', name: 'snail', tags: ['animal', 'mollusc', 'slow'] },
  { char: '🐙', name: 'octopus', tags: ['animal', 'ocean', 'mollusc'] },
  { char: '🦑', name: 'squid', tags: ['animal', 'ocean', 'mollusc'] },
  { char: '🐝', name: 'bee', tags: ['animal', 'insect', 'pollinator'] },
  { char: '🦋', name: 'butterfly', tags: ['animal', 'insect'] },
  { char: '🐜', name: 'ant', tags: ['animal', 'insect', 'small'] },
  { char: '🕷️', name: 'spider', tags: ['animal', 'arachnid'] },
  { char: '🦈', name: 'shark', tags: ['animal', 'ocean', 'fish'] },
  { char: '🐋', name: 'whale', tags: ['animal', 'ocean', 'mammal', 'big'] },
  { char: '🦖', name: 't-rex', tags: ['dinosaur', 'fossil', 'extinct'] },
  { char: '🦴', name: 'bone', tags: ['skeleton', 'fossil'] },
  { char: '🧠', name: 'brain', tags: ['brain', 'mind', 'smart'] },
  { char: '🫀', name: 'anatomical heart', tags: ['heart', 'body', 'blood'] },
  { char: '👀', name: 'eyes', tags: ['look', 'see', 'attention'] },
  { char: '🤯', name: 'exploding head', tags: ['wow', 'surprise', 'mind blown'] },
  { char: '😮', name: 'open mouth', tags: ['wow', 'surprise'] },
  { char: '🤔', name: 'thinking face', tags: ['question', 'think'] },
  { char: '😂', name: 'tears of joy', tags: ['funny', 'laugh'] },
  { char: '😱', name: 'screaming face', tags: ['scary', 'shock'] },
  { char: '❓', name: 'question mark', tags: ['question'] },
  { char: '❗', name: 'exclamation mark', tags: ['important', 'wow'] },
  { char: '✅', name: 'check mark', tags: ['true', 'yes', 'correct'] },
  { char: '❌', name: 'cross mark', tags: ['false', 'no', 'wrong', 'myth'] },
  { char: '💡', name: 'light bulb', tags: ['idea', 'fact'] },
  { char: '⏱️', name: 'stopwatch', tags: ['time', 'fast'] },
  { char: '📏', name: 'ruler', tags: ['size', 'measure'] },
  { char: '🔍', name: 'magnifying glass', tags: ['look', 'search', 'zoom'] },
];

/** The Noto file name of an emoji, for example "emoji_u1f9ea.svg". Variation selectors are left out, as Noto names its files. */
export function notoFileName(char: string): string {
  const codes = [...char].map((c) => c.codePointAt(0) ?? 0).filter((code) => code !== 0xfe0f);
  return `emoji_u${codes.map((code) => code.toString(16).padStart(4, '0')).join('_')}.svg`;
}
