// Splits text in the language being learned into pieces the interface can
// draw: plain runs, words that may carry a gloss, and *emphasized* spans.

export interface Token {
  text: string;
  word: boolean;
  strong: boolean;
}

const WORD = /\p{L}[\p{L}\p{M}'’-]*/gu;

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const spans = source.split('*');
  spans.forEach((span, index) => {
    // With paired asterisks, every odd span is emphasized.
    const strong = index % 2 === 1;
    let last = 0;
    for (const match of span.matchAll(WORD)) {
      if (match.index > last) tokens.push({ text: span.slice(last, match.index), word: false, strong });
      tokens.push({ text: match[0], word: true, strong });
      last = match.index + match[0].length;
    }
    if (last < span.length) tokens.push({ text: span.slice(last), word: false, strong });
  });
  return tokens;
}

/**
 * Words that English uses all the time and that none of the nine languages spells the same way.
 * Words such as "to", "a", "my", "we", "was", "will", "her", "not", "on", "in", "do", and "so" are left out, because
 * Polish, German, Spanish, French, or Italian has them too.
 */
const ENGLISH_ONLY = new Set(
  (
    'the of and is are were you your that this with what where when who how does did have had they she his him from for there would been their our ' +
    'be can could should must if at please cannot every very about because which these those than then them some any ' +
    'ago year years got born yet never always home yesterday tomorrow today two three four five ' +
    "it's don't i'm i've i'll can't didn't doesn't isn't wasn't won't we're they're he's she's that's what's"
  ).split(' '),
);

/**
 * True for an exercise whose prompts are in English, such as sentences to translate into the language.
 * Their words are not looked up in the pack's glosses: "I" would show the Polish word "i", and "die" the German article.
 *
 * An exercise is taken as a whole, so that a short prompt such as "nine, ten, eleven" goes with its neighbors.
 * Words in brackets are not counted. In an English prompt they are a note, such as "(to a friend)", and in a prompt in
 * the language they are a hint in English, such as "t_ (you)". The pronoun "I" counts as English where it does not
 * open the prompt, since Polish and Italian have a capital "I" only there.
 */
export function promptsInEnglish(prompts: string[]): boolean {
  const sentences = prompts
    .map((p) => p.replace(/\([^)]*\)/g, ' ').replace(/’/g, "'").match(WORD) ?? [])
    .filter((words) => words.length >= 2);
  if (sentences.length === 0) return false;
  const english = sentences.filter((words) => words.some((w, i) => ENGLISH_ONLY.has(w.toLowerCase()) || (w === 'I' && i > 0) || (w === 'I' && words.length > 1 && /^[a-z]/.test(words[1]!) && ENGLISH_AFTER_I.has(words[1]!))));
  return english.length * 2 >= sentences.length;
}

/** What follows "I" at the head of an English sentence. Polish "I" there is followed by other words. */
const ENGLISH_AFTER_I = new Set('am was will have had do did would could should can cannot must want need like love live work speak think know see went go come grew stopped wish lent'.split(' '));

export function dictionaryUrl(template: string, word: string): string {
  return template.replace('{word}', encodeURIComponent(word));
}
