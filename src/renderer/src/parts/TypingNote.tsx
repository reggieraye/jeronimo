import { useEffect, useState } from 'react';
import { heldLetters, listed } from '../../../shared/typing';

const SHOWN = 'typingNoteShown';
/** How many times a learner is told. After that they know. */
const TIMES = 3;

const shown = (): number => {
  try {
    return Number(localStorage.getItem(SHOWN) ?? 0);
  } catch {
    return 0;
  }
};

/**
 * Tells a learner on a Mac how to type the letters that the answers here need.
 * It is shown the first few times such letters are asked for, and then no more.
 */
export function TypingNote({ answers }: { answers: string[] }) {
  const letters = heldLetters(answers).slice(0, 4);
  const [show] = useState(() => document.documentElement.dataset['platform'] === 'darwin' && shown() < TIMES);
  const needed = show && letters.length > 0;
  useEffect(() => {
    if (!needed) return;
    try {
      localStorage.setItem(SHOWN, String(shown() + 1));
    } catch {
      // The note is shown again another time.
    }
  }, [needed]);
  if (!needed) return null;
  const keys = [...new Set(letters.map((l) => l.key))];
  return (
    <p className="t-gloss">
      To type {listed(letters.map((l) => l.letter))}, hold down the key for {listed(keys)}, and choose the letter.
    </p>
  );
}
