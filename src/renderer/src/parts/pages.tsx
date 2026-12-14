import type { ReactNode } from 'react';
import type { LoadedPack, Page, Section, TableData } from '../../../shared/types';
import { Target } from '../text';
import { artUrl } from '../screens/Landing';

// One renderer per kind of page. Each page holds close to one element.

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
              <td key={j} className="t-target-display">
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

export function PageView({ page, pack, section }: { page: Page; pack: LoadedPack; section: Section }) {
  switch (page.type) {
    case 'art': {
      const record = pack.art.find((a) => a.id === page.art);
      return (
        <>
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
        </>
      );
    }

    case 'rule':
      return (
        <>
          <h2 className="t-rule-heading">{page.heading}</h2>
          {page.body.map((paragraph, i) => (
            <p key={i} className="t-body" style={{ maxWidth: '58ch' }}>
              {paragraph}
            </p>
          ))}
          {page.table && <Paradigm table={page.table} />}
          {page.examples && (
            <div className="examples">
              {page.examples.map((example, i) => (
                <div key={i} style={{ display: 'contents' }}>
                  <p className="t-target-display">
                    <Target>{example.target}</Target>
                  </p>
                  <p className="t-gloss">{example.gloss}</p>
                </div>
              ))}
            </div>
          )}
        </>
      );

    case 'exercise':
      return (
        <>
          <p className="t-body centered">{page.instruction}</p>
          <div className="prompts">
            {page.prompts.map((prompt, i) => (
              <label key={i} className="labeled">
                {prompt.prompt &&
                  (prompt.target ? (
                    <span className="t-target">
                      <Target plain>{prompt.prompt}</Target>
                    </span>
                  ) : (
                    <span className="t-body">{prompt.prompt}</span>
                  ))}
                {page.long ? <textarea className="field" spellCheck={false} /> : <input className="field" spellCheck={false} />}
              </label>
            ))}
          </div>
          <Note>Answers are graded once a language model is connected.</Note>
        </>
      );

    case 'item':
      return (
        <>
          <p className="t-target-display" style={{ fontSize: undefined }}>
            <Target plain>{page.headword}</Target>
          </p>
          <p className="t-gloss">{page.gloss}</p>
          <div style={{ height: 8 }} />
          <p className="t-target">
            <Target>{page.example}</Target>
          </p>
          <p className="t-gloss">{page.exampleGloss}</p>
        </>
      );

    case 'reading':
      return page.channel === 'graded' ? (
        <div className="reading">
          <p className="t-target-display">
            <Target plain>{page.title}</Target>
          </p>
          {page.paragraphs.map((paragraph, i) => (
            <p key={i} className="t-target">
              <Target>{paragraph}</Target>
            </p>
          ))}
          <p className="t-gloss">{page.source}</p>
        </div>
      ) : (
        <>
          <p className="t-body centered">To learn by heart.</p>
          <p className="t-target-display">
            <Target>{page.title}</Target>
          </p>
          {page.translation && <p className="t-gloss">{page.translation}</p>}
          <p className="t-gloss">{page.source}</p>
        </>
      );

    case 'listening':
      return (
        <>
          <p className="t-target-display">
            <Target plain>{page.title}</Target>
          </p>
          <p className="t-body centered" style={{ maxWidth: '48ch' }}>
            {page.instruction}
          </p>
          <button className="action" disabled>
            Play
          </button>
          <div className="prompts">
            <textarea className="field" spellCheck={false} aria-label="Dictation" />
          </div>
          <Note>The recording is made once a voice service is connected.</Note>
        </>
      );

    case 'speaking':
      return (
        <>
          <div className="figure-box">
            <p className="t-gloss">Figure to be chosen</p>
          </div>
          <p className="t-label ruled">
            {page.persona} · {page.accent}
          </p>
          <p className="t-body centered" style={{ maxWidth: '48ch' }}>
            {page.scenario}
          </p>
          <button className="action" disabled>
            Hold to speak
          </button>
          <Note>Conversation opens once the voice services are connected.</Note>
        </>
      );

    case 'debrief':
      return (
        <>
          <div className="transcript">
            {page.turns.map((turn, i) => {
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
                        <p className="t-gloss">{turn.error.tag}</p>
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
          <div style={{ height: 8 }} />
          <p className="t-label ruled">Added to your reviews</p>
          <ul className="plain-list">
            {page.reviewItems.map((item, i) => (
              <li key={i} className="t-target">
                <Target plain>{item}</Target>
              </li>
            ))}
          </ul>
          <Note>A specimen transcript. Real debriefs come from your own conversations.</Note>
        </>
      );

    case 'fixlist':
      return (
        <>
          <p className="t-label ruled">{page.heading}</p>
          <ul className="plain-list">
            {page.items.map((item, i) => (
              <li key={i} className="t-target">
                <Target plain>{item}</Target>
              </li>
            ))}
          </ul>
          <Note>A specimen list. A real test ends with what your own answers show.</Note>
        </>
      );
  }
}
