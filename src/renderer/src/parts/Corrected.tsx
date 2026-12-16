import { changes } from '../../../shared/diff';
import { Target } from '../text';

/**
 * An answer with its correction marked in it: the wrong words struck out, the
 * right ones written in after them. An answer with too little in common with the
 * right one is shown whole, struck out, above it.
 */
export function Corrected({ given, corrected }: { given: string; corrected: string }) {
  if (!given.trim()) {
    return (
      <p className="t-target">
        <Target plain>{corrected}</Target>
      </p>
    );
  }
  const parts = changes(given, corrected);
  if (!parts) {
    return (
      <>
        <p className="t-target">
          <del className="struck">{given}</del>
        </p>
        <p className="t-target">
          <ins className="written-in">{corrected}</ins>
        </p>
      </>
    );
  }
  return (
    <p className="t-target">
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && ' '}
          {part.kind === 'same' ? part.text : part.kind === 'removed' ? <del className="struck">{part.text}</del> : <ins className="written-in">{part.text}</ins>}
        </span>
      ))}
    </p>
  );
}
