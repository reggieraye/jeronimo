// Checks a typed answer against the answers a pack accepts. This is the
// fixed-answer checking that works offline; open answers go to a language
// model from phase 3.

/** French words whose circumflex on i or u is kept by the spelling of 1990, because it tells them from another word. */
const KEEPS_CIRCUMFLEX = /^(dû|mûre?s?|sûre?s?|jeûnes?)$/i;

function tidy(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[‘’]/g, "'")
    // French joins o and e in sœur and œuf, and few keyboards have the joined letter, so the two letters typed apart are the same word.
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'Oe')
    .replace(/æ/g, 'ae')
    // French spells the word for a key in two ways, clé and clef, and both are right.
    .replace(/(?<![\p{L}])([Cc])lef(s?)(?![\p{L}])/gu, '$1lé$2')
    // French spelling since 1990 writes i and u without the circumflex, as in connait, diner, and aout, and both spellings are right.
    // The few words that the circumflex tells apart from another word keep it.
    .replace(/[\p{L}]+/gu, (word) => (/[îûÎÛ]/.test(word) && !KEEPS_CIRCUMFLEX.test(word) ? word.replace(/î/g, 'i').replace(/û/g, 'u').replace(/Î/g, 'I').replace(/Û/g, 'U') : word))
    // Quotation marks are typed in many ways, and none of them is what an exercise tests.
    .replace(/[„”“"«»]/g, '')
    // A colon and a dash cannot be heard in a dictation, and no exercise turns on them.
    // The sign for three periods is dropped as the periods are.
    .replace(/[.!?;,:—–…]+/g, ' ')
    // The same marks as Arabic writes them.
    .replace(/[،؛؟]+/g, ' ')
    // Arabic is written without its vowel marks, and a learner who adds them, or the stroke that lengthens a word, is not wrong.
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    // Chinese sets its marks full width and writes no spaces, so its marks and any spaces beside a character are dropped.
    .replace(/[。，、？！；：「」『』《》（）]+/g, '')
    .replace(/(?<=\p{Script=Han})\s+|\s+(?=\p{Script=Han})/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Text in the language being learned must match exactly, capitals and accents
 * included, because those are part of what is being learned. English is
 * compared without regard to capitals or a leading article.
 */
export function matches(answer: string, accepted: string[], inTarget: boolean): boolean {
  const given = tidy(answer);
  if (!given) return false;
  if (inTarget) return accepted.some((a) => tidy(a) === given);
  const plain = (text: string) =>
    tidy(text)
      .toLowerCase()
      .replace(/^(the|a|an|to) /, '');
  return accepted.some((a) => plain(a) === plain(given));
}
