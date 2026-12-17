import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import type { LoadedPack } from '../../shared/types';
import { dictionaryUrl, tokenize } from '../../shared/tokens';
import { bridge } from './bridge';

/** The pack whose text is on screen. Glosses and the dictionary link come from it. */
export const PackContext = createContext<LoadedPack | null>(null);

/** Gives an instruction the app repeats in the language of the course text. It stays in English outside a section. */
export const InstructionContext = createContext<(english: string) => string>((english) => english);

/**
 * Text in the language being learned. A word with a gloss in the pack shows it
 * on hover, with no service call, and opens the outside dictionary on a click.
 */
export function Target({ children, plain = false }: { children: string; plain?: boolean }): ReactNode {
  const pack = useContext(PackContext);
  return tokenize(children).map((token, index) => {
    const entry = token.word && !plain ? pack?.glosses[token.text.toLowerCase()] : undefined;
    let node: ReactNode = token.text;
    if (entry) {
      const template = pack?.manifest.dictionary?.urlTemplate;
      const url = template ? dictionaryUrl(template, entry.lemma ?? token.text) : undefined;
      const open = (event: MouseEvent) => {
        event.preventDefault();
        if (url) void bridge().openExternal(url);
      };
      node = (
        <a className="w" href={url ?? '#'} onClick={open}>
          {token.text}
          <span className="tip">{entry.gloss}</span>
        </a>
      );
    }
    return token.strong ? (
      <span className="strong" key={index}>
        {node}
      </span>
    ) : (
      <span key={index}>{node}</span>
    );
  });
}

/**
 * Explanation in English. A form of the language being learned is cited as
 * *form* and set with weight; a word that is mentioned and not used is written
 * _word_ and set in italics, the one place italics are needed.
 */
export function Prose({ children }: { children: string }): ReactNode {
  return children.split(/(\*[^*]+\*|_[^_]+_)/).map((piece, index) => {
    if (piece.length > 2 && piece.startsWith('*') && piece.endsWith('*')) {
      return (
        <span className="strong" key={index}>
          {piece.slice(1, -1)}
        </span>
      );
    }
    if (piece.length > 2 && piece.startsWith('_') && piece.endsWith('_')) return <em key={index}>{piece.slice(1, -1)}</em>;
    return <span key={index}>{piece}</span>;
  });
}
