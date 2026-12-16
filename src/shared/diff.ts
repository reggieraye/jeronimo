// Shows a correction the way an editor marks a manuscript: what was wrong is
// struck out where it stands, and what is right is written in after it.

export interface Change {
  kind: 'same' | 'removed' | 'added';
  text: string;
}

/** Two words are the same if they differ only in the punctuation around them. */
const bare = (word: string) => word.normalize('NFC').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || word;

/**
 * The changes, word by word, that turn `given` into `corrected`. Returns null
 * when less than a third of the words survive, since the two are then easier to
 * read one above the other.
 */
export function changes(given: string, corrected: string): Change[] | null {
  const a = given.trim().split(/\s+/).filter(Boolean);
  const b = corrected.trim().split(/\s+/).filter(Boolean);
  // With the same words throughout, only punctuation was corrected, and that is then what is shown.
  const punctuationOnly = a.length === b.length && a.every((w, i) => bare(w) === bare(b[i]!));
  const same = punctuationOnly ? (x: string, y: string) => x === y : (x: string, y: string) => bare(x) === bare(y);

  // The longest run of words the two have in common, in order.
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      common[i]![j] = same(a[i]!, b[j]!) ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!);
    }
  }
  if (common[0]![0]! * 3 < Math.max(a.length, b.length)) return null;

  const result: Change[] = [];
  const add = (kind: Change['kind'], text: string) => {
    const last = result[result.length - 1];
    if (last?.kind === kind) last.text += ` ${text}`;
    else result.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i]!, b[j]!)) {
      add('same', b[j]!);
      i += 1;
      j += 1;
    } else if (i < a.length && (j === b.length || common[i + 1]![j]! >= common[i]![j + 1]!)) add('removed', a[i++]!);
    else add('added', b[j++]!);
  }
  // Within one place, what was struck out comes before what replaces it.
  for (let k = 1; k < result.length; k += 1) {
    if (result[k]!.kind === 'removed' && result[k - 1]!.kind === 'added') [result[k - 1], result[k]] = [result[k]!, result[k - 1]!];
  }
  return result;
}
