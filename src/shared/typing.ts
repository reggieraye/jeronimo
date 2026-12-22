// Letters and marks of a language that an English keyboard has no key for, such as ä, ß, and ¿.
// On a Mac a learner types a letter by holding down the key of its plain letter, and a mark with the Option key.

const KEY: Record<string, string> = { ß: 's', æ: 'a', œ: 'o', ø: 'o', ł: 'l' };

/** How each mark is typed on a Mac with an American keyboard. */
const MARKS: Record<string, string> = {
  '¿': 'hold down Option and Shift, and press the key for ?',
  '¡': 'hold down Option, and press 1',
};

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

/** The marks in `texts` that are typed with the Option key, each with how to type it, in order of first use. */
export function optionMarks(texts: string[]): { mark: string; how: string }[] {
  const all = texts.join(' ');
  return Object.entries(MARKS)
    .filter(([mark]) => all.includes(mark))
    .sort(([a], [b]) => all.indexOf(a) - all.indexOf(b))
    .map(([mark, how]) => ({ mark, how }));
}

/** "ä, ö, or ß" */
export function listed(words: string[]): string {
  if (words.length <= 2) return words.join(' or ');
  return `${words.slice(0, -1).join(', ')}, or ${words.at(-1)}`;
}
