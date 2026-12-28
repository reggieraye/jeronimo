import { useContext, type ReactNode } from 'react';
import { answerPlaces, placeOf } from '../../../shared/places';
import { promptsInEnglish } from '../../../shared/tokens';
import type { Block, LoadedPack, Page, PartKind, Section, TableData } from '../../../shared/types';
import { Credit, PackContext, Prose, Target } from '../text';
import { Feedback, useAnswers } from './answers';
import { Corrected } from './Corrected';
import { Debrief, RuleErrors, Speaking } from './conversation';
import { Listening } from './Listening';
import { Retelling } from './Retelling';
import { Heard, HeardAhead, Say, Sounds } from './Sounds';
import { TypingNote } from './TypingNote';
import { artUrl } from '../screens/Landing';

// One renderer per kind of block. A page stacks the blocks that belong together.

function Paradigm({ table }: { table: TableData }) {
  return (
    <table className="paradigm">
      <thead>
        <tr>
          {table.columns.map((column, i) => (
            <th key={i} scope="col" className="t-label">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, i) => (
          <tr key={i}>
            {row.label !== undefined && (
              <th scope="row" className="t-label">
                {row.label}
              </th>
            )}
            {row.cells.map((cell, j) => (
              <td key={j} className="t-target">
                <Target>{cell}</Target>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A headword. Where its meaning is given in the language, the English is seen on hover. */
function Glossed({ children, english }: { children: string; english?: string }) {
  if (!english) return <Target plain>{children}</Target>;
  return (
    <span className="w" tabIndex={0}>
      {children}
      <span className="tip">{english}</span>
    </span>
  );
}

/** A small picture in line that belongs to a list of words or to a reading. Its paper is dropped, so that the lines stand on the page. */
function Picture({ pack, id }: { pack: LoadedPack; id?: string }) {
  const record = pack.art.find((a) => a.id === id);
  if (!record) return null;
  return (
    <figure className="picture">
      <img src={artUrl(pack, record.id)} alt={record.caption[0]} />
      <figcaption className="t-gloss">{record.caption[0]}</figcaption>
    </figure>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="t-gloss">{children}</p>;
}

type ExerciseBlock = Extract<Block, { type: 'exercise' }>;

/** Prompts with a field under each. An exercise is checked on the spot. A test is graded whole, at its end. */
function Exercise({ block, kind, page, index }: { block: ExerciseBlock; kind: PartKind; page: number; index: number }) {
  const answers = useAnswers();
  const test = kind === 'test';
  const places = block.prompts.map((_, i) => placeOf(kind, page, index, i));
  const toCheck = places.filter((place) => answers.value(place).trim() && !answers.attempt(place));
  const waiting = places.some((place) => answers.attempt(place)?.grade === null);
  const readOnly = test && !answers.taking;
  // A prompt shows no gloss in a test, where the exercise says a gloss would give the answer away, or where the prompt
  // is in English. A prompt marked `target` is in the language, whatever its neighbors are.
  const english = promptsInEnglish(block.prompts.filter((p) => !p.target).map((p) => p.prompt));
  const plainPrompt = (prompt: { target?: boolean }) => test || block.glosses === false || (english && !prompt.target);
  return (
    <div className="block">
      <p className="t-instruction">
        <Prose>{block.instruction}</Prose>
      </p>
      <TypingNote answers={block.prompts.flatMap((prompt) => (prompt.target ? [] : (prompt.answers ?? [])))} />
      <div className="prompts">
        {block.prompts.map((prompt, i) => {
          const place = places[i]!;
          const field = {
            className: 'field',
            spellCheck: false,
            autoComplete: 'off',
            readOnly,
            value: answers.value(place),
            onChange: (event: { target: { value: string } }) => answers.write(place, event.target.value),
          };
          return (
            <div key={i} className="labeled">
              <label className="labeled">
                {prompt.prompt && (
                  <span className="t-prompt">
                    <Target plain={plainPrompt(prompt)}>{prompt.prompt}</Target>
                  </span>
                )}
                {block.long ? <textarea aria-label={prompt.prompt ? undefined : block.instruction} {...field} /> : <input {...field} />}
              </label>
              <Feedback attempt={answers.attempt(place)} />
            </div>
          );
        })}
      </div>
      {!test && (
        <button type="button" className="tool" disabled={answers.busy || toCheck.length === 0} onClick={() => void answers.submit(toCheck)}>
          {answers.busy ? 'Checking' : 'Check answers'}
        </button>
      )}
      {!test && waiting && !answers.busy && answers.saved.problem && <Note>{answers.saved.problem}</Note>}
    </div>
  );
}

/** The end of the test: whether it was passed, then the answers to look at again. The score itself is on the Scores page. */
function TestEnd({ heading, section }: { heading: string; section: Section }) {
  const { saved, busy, taking } = useAnswers();
  const pack = useContext(PackContext);
  if (busy) return <p className="t-body">Your test is being graded.</p>;
  if (!saved.test || taking) return <p className="t-body">You have not finished this test.</p>;
  if (saved.test.score === null) {
    return <p className="t-body">{saved.problem ?? 'Your answers are kept, and will be graded the next time you open this section.'}</p>;
  }
  const asked = new Map(answerPlaces(section).map((p) => [p.place, p]));
  const wrong = saved.attempts.filter((a) => asked.get(a.place)?.test && !a.disputed && (a.grade ?? 1) < 1);
  return (
    <div className="block">
      <p className="t-body">
        {saved.test.passed ? 'You passed this test.' : 'You have not passed this test yet. Go over these answers, and then take it again.'}
      </p>
      {wrong.length > 0 && pack && (
        <>
          <p className="t-label ruled">{heading}</p>
          <div className="prompts">
            {wrong.map((a) => (
              <div key={a.id}>
                <p className="t-prompt">
                  <Target plain>{asked.get(a.place)!.prompt || asked.get(a.place)!.instruction}</Target>
                </p>
                {!a.answer && <p className="t-gloss">You gave no answer.</p>}
                {a.corrected ? <Corrected given={a.answer} corrected={a.corrected} /> : <p className="t-target">{a.answer}</p>}
                {a.errors.map((e, i) => (
                  <p key={i} className="t-gloss">
                    <Prose>{e.explanation}</Prose>
                  </p>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function BlockView({
  block,
  pack,
  section,
  kind,
  page,
  index,
  underTitle,
}: {
  block: Block;
  pack: LoadedPack;
  section: Section;
  kind: PartKind;
  page: number;
  index: number;
  underTitle?: ReactNode;
}) {
  switch (block.type) {
    case 'art': {
      const record = pack.art.find((a) => a.id === block.art);
      return (
        <div className="block centered">
          {record && (
            <figure className="plate">
              <img src={artUrl(pack, record.id)} alt={record.caption[0]} />
              <figcaption className="plate-caption">
                <p className="t-gloss">{record.caption[0]}</p>
              </figcaption>
            </figure>
          )}
          <h1 className="t-section-title">{section.title}</h1>
          {underTitle}
        </div>
      );
    }

    case 'rule':
      return (
        <div className="block">
          <h2 className="t-rule-heading">{block.heading}</h2>
          {block.body.map((paragraph, i) => (
            <p key={i} className="t-body">
              <Prose>{paragraph}</Prose>
            </p>
          ))}
          {block.table && <Paradigm table={block.table} />}
          {block.examples && (
            <div className="pairs">
              {block.examples.map((example, i) => (
                <div key={i} style={{ display: 'contents' }}>
                  <p className="t-target">
                    <Target>{example.target}</Target>
                  </p>
                  <p className="t-translation">{example.gloss}</p>
                </div>
              ))}
            </div>
          )}
          {!block.aside && <RuleErrors rule={block.id ?? block.heading} />}
        </div>
      );

    case 'exercise':
      return <Exercise block={block} kind={kind} page={page} index={index} />;

    case 'items':
      return (
        <div className="block">
          {block.heading && <h2 className="t-rule-heading">{block.heading}</h2>}
          <Picture pack={pack} id={block.picture} />
          {!block.silent && <HeardAhead texts={block.entries.map((entry) => entry.headword)} />}
          <div className="entries">
            {block.entries.map((entry, i) => (
              <div key={i} className="entry">
                <p className="t-target headword">
                  {block.silent ? (
                    <Glossed english={entry.english}>{entry.headword}</Glossed>
                  ) : (
                    <Heard text={entry.headword} turn={i}>
                      <Glossed english={entry.english}>{entry.headword}</Glossed>
                    </Heard>
                  )}
                </p>
                {/* A definition in the language is the language. Its English takes the quiet color. */}
                <p className={entry.english ? 't-target' : 't-translation'}>{entry.gloss}</p>
                <p className="t-target">
                  <Target>{entry.example}</Target>
                </p>
                <p className="t-translation">{entry.exampleGloss}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'reading':
      return block.channel === 'graded' || block.paragraphs.length > 0 ? (
        <div className="block">
          <Picture pack={pack} id={block.picture} />
          <h2 className="t-rule-heading">
            <Target>{block.title}</Target>
          </h2>
          {block.paragraphs.map((paragraph, i) => (
            <p key={i} className="t-target verse">
              <Target>{paragraph}</Target>
            </p>
          ))}
          <p className="t-gloss source">
            <Credit>{block.source}</Credit>
          </p>
        </div>
      ) : (
        <div className="block">
          <Picture pack={pack} id={block.picture} />
          <p className="t-passage verse">
            <Target>{block.title}</Target>
          </p>
          {block.translation && <p className="t-translation">{block.translation}</p>}
          <p className="t-gloss source">
            <Credit>{block.source}</Credit>
          </p>
        </div>
      );

    case 'listening':
      return <Listening block={block} kind={kind} page={page} index={index} />;

    case 'speaking':
      return <Speaking block={block} pack={pack} />;

    case 'sounds':
      return <Sounds block={block} />;

    case 'say':
      return <Say block={block} />;

    case 'retelling':
      return <Retelling block={block} />;

    case 'debrief':
      return <Debrief />;

    case 'fixlist':
      return <TestEnd heading={block.heading} section={section} />;
  }
}

export function PageView({
  page,
  at,
  kind,
  pack,
  section,
  underTitle,
}: {
  page: Page;
  at: number;
  kind: PartKind;
  pack: LoadedPack;
  section: Section;
  /** Stands under the title on the page that opens the section. */
  underTitle?: ReactNode;
}) {
  return (
    <>
      {page.blocks.map((block, index) => (
        <BlockView key={index} block={block} pack={pack} section={section} kind={kind} page={at} index={index} underTitle={underTitle} />
      ))}
    </>
  );
}
