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

export function dictionaryUrl(template: string, word: string): string {
  return template.replace('{word}', encodeURIComponent(word));
}
