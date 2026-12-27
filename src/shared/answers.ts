// Checks a typed answer against the answers a pack accepts. This is the
// fixed-answer checking that works offline; open answers go to a language
// model from phase 3.

function tidy(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[‘’]/g, "'")
    // Quotation marks are typed in many ways, and none of them is what an exercise tests.
    .replace(/[„”“"«»]/g, '')
    // A colon and a dash cannot be heard in a dictation, and no exercise turns on them.
    // The sign for three periods is dropped as the periods are.
    .replace(/[.!?;,:—–…]+/g, ' ')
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
