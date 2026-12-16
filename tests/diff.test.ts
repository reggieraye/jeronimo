import { describe, expect, it } from 'vitest';
import { changes } from '../src/shared/diff';

/** Written as an editor would: [struck out] and {written in}. */
const marked = (given: string, corrected: string) =>
  changes(given, corrected)
    ?.map((c) => (c.kind === 'same' ? c.text : c.kind === 'removed' ? `[${c.text}]` : `{${c.text}}`))
    .join(' ') ?? null;

describe('marking a correction', () => {
  it('strikes out the wrong word and writes the right one after it', () => {
    expect(marked('Der Lampe ist neu.', 'Die Lampe ist neu.')).toBe('[Der] {Die} Lampe ist neu.');
    expect(marked('Le lo di ayer', 'Se lo di ayer.')).toBe('[Le] {Se} lo di ayer.');
    expect(marked('Ich will lernen Deutsch.', 'Ich will Deutsch lernen.')).toMatch(/^Ich will .*Deutsch.*lernen/);
  });

  it('shows a missing word, an extra word, and a word that only lacks its umlaut', () => {
    expect(marked('Ich habe Hund.', 'Ich habe einen Hund.')).toBe('Ich habe {einen} Hund.');
    expect(marked('Estoy buscando para mis llaves', 'Estoy buscando mis llaves')).toBe('Estoy buscando [para] mis llaves');
    expect(marked('die Stuhle sind neu', 'die Stühle sind neu')).toBe('die [Stuhle] {Stühle} sind neu');
  });

  it('leaves punctuation alone unless it is all that was wrong', () => {
    expect(marked('Das Haus ist klein', 'Das Haus ist klein.')).toBe('Das Haus ist [klein] {klein.}');
    expect(marked('der haus ist klein', 'Das Haus ist klein.')).toBe('[der haus] {Das Haus} ist klein.');
  });

  it('gives up on an answer that has too little in common', () => {
    expect(changes('No lo sé', 'Le presté mi paraguas y nunca me lo devolvió.')).toBeNull();
    expect(changes('Tisch', 'der Stuhl, die Stühle')).toBeNull();
  });
});
