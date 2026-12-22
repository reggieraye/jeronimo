import { useEffect, useState } from 'react';
import { heldLetters, listed, optionMarks } from '../../../shared/typing';

const SHOWN = 'typingNoteShown';
/** How many times a learner is told how to type one letter or mark. After that they know. */
const TIMES = 3;

/** How often each letter and mark has been explained. */
const shown = (): Record<string, number> => {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(SHOWN) ?? '{}');
    return kept && typeof kept === 'object' ? (kept as Record<string, number>) : {};
  } catch {
    return {};
  }
};

/**
 * Tells a learner on a Mac how to type the letters and marks that the answers here need.
 * Each one is explained the first few times it is asked for, and then no more.
 */
export function TypingNote({ answers }: { answers: string[] }) {
  const [told] = useState(() => {
    if (document.documentElement.dataset['platform'] !== 'darwin') return { letters: [], marks: [] };
    const before = shown();
    const fresh = (sign: string) => (before[sign] ?? 0) < TIMES;
    return { letters: heldLetters(answers).filter((l) => fresh(l.letter)), marks: optionMarks(answers).filter((m) => fresh(m.mark)) };
  });
  const signs = [...told.letters.map((l) => l.letter), ...told.marks.map((m) => m.mark)].join('');
  useEffect(() => {
    if (!signs) return;
    try {
      const counts = shown();
      for (const sign of signs) counts[sign] = (counts[sign] ?? 0) + 1;
      localStorage.setItem(SHOWN, JSON.stringify(counts));
    } catch {
      // The note is shown again another time.
    }
  }, [signs]);
  if (!signs) return null;
  const keys = [...new Set(told.letters.map((l) => l.key))];
  return (
    <p className="t-gloss">
      {told.letters.length > 0 && `To type ${listed(told.letters.map((l) => l.letter))}, hold down the key for ${listed(keys)}, and choose the letter. `}
      {told.marks.map((m) => `To type ${m.mark}, ${m.how}. `).join('')}
    </p>
  );
}
