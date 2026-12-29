import { useEffect, useRef, useState } from 'react';

/** A field a learner writes an answer in. The search field of the left column is not one. */
const answerField = (element: EventTarget | null): HTMLInputElement | HTMLTextAreaElement | null => {
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) return null;
  if (element instanceof HTMLInputElement && element.type !== 'text') return null;
  if (element.readOnly || element.disabled || element.closest('.rail')) return null;
  return element;
};

/** Puts `text` where the caret stands, in the way React hears. */
function insert(field: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const from = field.selectionStart ?? field.value.length;
  const to = field.selectionEnd ?? from;
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(field, field.value.slice(0, from) + text + field.value.slice(to));
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.setSelectionRange(from + text.length, from + text.length);
}

/**
 * The letters of the language that an English keyboard has no key for, as a row of buttons.
 * A press puts the letter into the answer being written. The row stands only while an answer is being written,
 * and only where the system has no way of its own. A Mac has one, the held key.
 */
export function Letters({ letters }: { letters: string | undefined }) {
  const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [writing, setWriting] = useState(false);
  const [capital, setCapital] = useState(false);
  const offered = !!letters && document.documentElement.dataset['platform'] !== 'darwin';

  useEffect(() => {
    if (!offered) return;
    const into = (event: FocusEvent) => {
      field.current = answerField(event.target);
      setWriting(!!field.current);
    };
    const out = () => {
      field.current = null;
      setWriting(false);
    };
    const shift = (event: KeyboardEvent) => setCapital(event.shiftKey);
    document.addEventListener('focusin', into);
    document.addEventListener('focusout', out);
    document.addEventListener('keydown', shift);
    document.addEventListener('keyup', shift);
    return () => {
      document.removeEventListener('focusin', into);
      document.removeEventListener('focusout', out);
      document.removeEventListener('keydown', shift);
      document.removeEventListener('keyup', shift);
    };
  }, [offered]);

  if (!offered || !writing) return null;
  return (
    <div className="letters" role="group" aria-label="Letters">
      {[...letters!].map((letter) => {
        const shown = capital && letter.toUpperCase().length === 1 ? letter.toUpperCase() : letter;
        return (
          <button
            key={letter}
            type="button"
            className="tool letter"
            tabIndex={-1}
            // The answer keeps the caret.
            onMouseDown={(event) => {
              event.preventDefault();
              if (field.current) insert(field.current, shown);
            }}
          >
            {shown}
          </button>
        );
      })}
    </div>
  );
}
