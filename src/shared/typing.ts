// Letters of a language that an English keyboard has no key for, such as ä and ß.
// On a Mac a learner types one by holding down the key of its plain letter.

const KEY: Record<string, string> = { ß: 's', æ: 'a', œ: 'o', ø: 'o', ł: 'l' };

/** The letters in `texts` that need a held key, each with the key to hold, in order of first use. Only the Latin alphabet is covered. */
export function heldLetters(texts: string[]): { letter: string; key: string }[] {
  const found = new Map<string, string>();
  for (const letter of texts.join(' ').toLowerCase().normalize('NFC')) {
    if (letter <= 'z' || found.has(letter)) continue;
    const key = KEY[letter] ?? letter.normalize('NFD')[0]!;
    if (key >= 'a' && key <= 'z' && key !== letter) found.set(letter, key);
  }
  return [...found].map(([letter, key]) => ({ letter, key }));
}

/** "ä, ö, or ß" */
export function listed(words: string[]): string {
  if (words.length <= 2) return words.join(' or ');
  return `${words.slice(0, -1).join(', ')}, or ${words.at(-1)}`;
}
