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
    // A gap written as underscores is drawn as one line, since the font sets each underscore apart from the next.
    let node: ReactNode = token.word
      ? token.text
      : token.text.split(/(_{2,})/).map((piece, i) => (/^_{2,}$/.test(piece) ? <span className="gap" key={i} role="img" aria-label="gap" /> : piece));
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

// A link as course text writes it. The address may hold a pair of parentheses, as many addresses of Wikisource do.
const LINK = /(\[[^\]]+\]\(https:\/\/(?:[^()\s]|\([^()\s]*\))+\))/;
const ONE_LINK = /^\[([^\]]+)\]\((https:\/\/(?:[^()\s]|\([^()\s]*\))+)\)$/;

/**
 * Explanation in English. A form of the language being learned is cited as
 * *form* and set with weight; a word that is mentioned and not used is written
 * _word_ and set in italics, the one place italics are needed. A name written as
 * [name](https://…) opens that page in the learner's browser, in the ink of the language.
 */
export function Prose({ children }: { children: string }): ReactNode {
  return children.split(LINK).map((part, at) => {
    const link = ONE_LINK.exec(part);
    if (link) {
      const open = (event: MouseEvent) => {
        event.preventDefault();
        void bridge().openExternal(link[2]!);
      };
      return (
        <a className="prose-link" href={link[2]} key={at} onClick={open}>
          {link[1]}
        </a>
      );
    }
    return part.split(/(\*[^*]+\*|_[^_]+_)/).map((piece, index) => {
      const key = `${at}-${index}`;
      if (piece.length > 2 && piece.startsWith('*') && piece.endsWith('*')) {
        return (
          <span className="strong" key={key}>
            {piece.slice(1, -1)}
          </span>
        );
      }
      if (piece.length > 2 && piece.startsWith('_') && piece.endsWith('_')) return <em key={key}>{piece.slice(1, -1)}</em>;
      return <span key={key}>{piece}</span>;
    });
  });
}

/**
 * The line that credits a reading. A name written as [name](https://…) opens that page in the
 * learner's browser. The address may hold a pair of parentheses, as many addresses of Wikisource do. It carries no underline, so that the line stays a quiet note.
 */
export function Credit({ children }: { children: string }): ReactNode {
  return children.split(LINK).map((piece, index) => {
    const link = ONE_LINK.exec(piece);
    if (!link) return <span key={index}>{piece}</span>;
    const open = (event: MouseEvent) => {
      event.preventDefault();
      void bridge().openExternal(link[2]!);
    };
    return (
      <a className="credit-link" href={link[2]} key={index} onClick={open}>
        {link[1]}
      </a>
    );
  });
}
