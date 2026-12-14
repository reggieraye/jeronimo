import type { ReactNode } from 'react';
import type { Block, LoadedPack, Page, Section, TableData } from '../../../shared/types';
import { Prose, Target } from '../text';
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

function Note({ children }: { children: ReactNode }) {
  return <p className="t-gloss">{children}</p>;
}

function BlockView({ block, pack, section }: { block: Block; pack: LoadedPack; section: Section }) {
  switch (block.type) {
    case 'art': {
      const record = pack.art.find((a) => a.id === block.art);
      return (
        <div className="block centered">
          {record && (
            <figure className="plate" tabIndex={0}>
              <img src={artUrl(pack, record.id)} alt={record.caption[0]} />
              <figcaption className="caption">
                <p className="t-gloss">{record.caption[0]}</p>
                <p className="t-gloss">{record.caption[1]}</p>
              </figcaption>
            </figure>
          )}
          <h1 className="t-section-title">{section.title}</h1>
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
        </div>
      );

    case 'exercise':
      return (
        <div className="block">
          <p className="t-body">{block.instruction}</p>
          <div className="prompts">
            {block.prompts.map((prompt, i) => (
              <label key={i} className="labeled">
                {prompt.prompt &&
                  (prompt.target ? (
                    <span className="t-target">
                      <Target plain>{prompt.prompt}</Target>
                    </span>
                  ) : (
                    <span className="t-translation">{prompt.prompt}</span>
                  ))}
                {block.long ? <textarea className="field" spellCheck={false} /> : <input className="field" spellCheck={false} />}
              </label>
            ))}
          </div>
        </div>
      );

    case 'items':
      return (
        <div className="block">
          <div className="entries">
            {block.entries.map((entry, i) => (
              <div key={i} className="entry">
                <p className="t-target headword">
                  <Target plain>{entry.headword}</Target>
                </p>
                <p className="t-translation">{entry.gloss}</p>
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
      return block.channel === 'graded' ? (
        <div className="block">
          <h2 className="t-rule-heading">
            <Target plain>{block.title}</Target>
          </h2>
          {block.paragraphs.map((paragraph, i) => (
            <p key={i} className="t-target">
              <Target>{paragraph}</Target>
            </p>
          ))}
          <Note>{block.source}</Note>
        </div>
      ) : (
        <div className="block centered">
          <p className="t-body">To learn by heart.</p>
          <p className="t-target-display">
            <Target>{block.title}</Target>
          </p>
          {block.translation && <p className="t-translation">{block.translation}</p>}
          <Note>{block.source}</Note>
        </div>
      );

    case 'listening':
      return (
        <div className="block">
          <h2 className="t-rule-heading">
            <Target plain>{block.title}</Target>
          </h2>
          <p className="t-body">{block.instruction}</p>
          <div>
            <button className="action" disabled>
              Play
            </button>
          </div>
          <textarea className="field" spellCheck={false} aria-label="Dictation" />
          <Note>The recording is made once a voice service is connected.</Note>
        </div>
      );

    case 'speaking':
      return (
        <div className="block centered">
          <div className="figure-box">
            <p className="t-gloss">Figure to be chosen</p>
          </div>
          <p className="t-label">
            {block.persona} · {block.accent}
          </p>
          <p className="t-body" style={{ maxWidth: '48ch' }}>
            {block.scenario}
          </p>
          <button className="action" disabled>
            Hold to speak
          </button>
          <Note>Conversation opens once the voice services are connected.</Note>
        </div>
      );

    case 'debrief':
      return (
        <div className="block">
          <div className="transcript">
            {block.turns.map((turn, i) => {
              const cut = turn.error ? turn.text.indexOf(turn.error.wrong) : -1;
              return (
                <div key={i} style={{ display: 'contents' }}>
                  <p className="t-label">{turn.speaker}</p>
                  <p className="t-target">
                    {turn.error && cut >= 0 ? (
                      <>
                        <Target plain>{turn.text.slice(0, cut)}</Target>
                        <span className="wrong">{turn.error.wrong}</span>
                        <Target plain>{turn.text.slice(cut + turn.error.wrong.length)}</Target>
                      </>
                    ) : (
                      <Target plain>{turn.text}</Target>
                    )}
                  </p>
                  <div>
                    {turn.error && (
                      <div className="correction">
                        <p className="t-label">{turn.error.tag}</p>
                        <p className="t-target">
                          <Target plain>{turn.error.correction}</Target>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="t-label ruled">Added to your reviews</p>
          <ul className="plain-list">
            {block.reviewItems.map((item, i) => (
              <li key={i} className="t-target">
                <Prose>{item}</Prose>
              </li>
            ))}
          </ul>
          <Note>A specimen transcript. Real debriefs come from your own conversations.</Note>
        </div>
      );

    case 'fixlist':
      return (
        <div className="block">
          <p className="t-label ruled">{block.heading}</p>
          <ul className="plain-list">
            {block.items.map((item, i) => (
              <li key={i} className="t-target">
                <Prose>{item}</Prose>
              </li>
            ))}
          </ul>
          <Note>A specimen list. A real test ends with what your own answers show.</Note>
        </div>
      );
  }
}

export function PageView({ page, pack, section }: { page: Page; pack: LoadedPack; section: Section }) {
  const graded = page.blocks.some((block) => block.type === 'exercise');
  return (
    <>
      {page.blocks.map((block, index) => (
        <BlockView key={index} block={block} pack={pack} section={section} />
      ))}
      {graded && (
        <div className="block">
          <Note>Answers are graded once a language model is connected.</Note>
        </div>
      )}
    </>
  );
}
