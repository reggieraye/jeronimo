import { useState } from 'react';
import type { Hit, HitGroup, HitKind } from '../../../shared/search';
import type { LoadedPack, Position } from '../../../shared/types';
import { artUrl } from '../screens/Landing';
import { Prose } from '../text';

/** The field a course is searched from: one line, with a magnifying glass at its left. */
export function SearchField({
  value,
  onChange,
  label = 'Search the course',
  boxed = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** In the left column of a lesson the field is a small box, which divides the course above from the lesson below. */
  boxed?: boolean;
}) {
  return (
    <div className={`search${boxed ? ' boxed' : ''}`}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12.5 12.5l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <input
        type="text"
        aria-label={label}
        placeholder={boxed ? 'Search' : label}
        value={value}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => event.key === 'Escape' && onChange('')}
      />
      {value !== '' && !boxed && (
        <button className="quiet" onClick={() => onChange('')}>
          Clear
        </button>
      )}
    </div>
  );
}

const NAMES: Record<HitKind, { label: string; all: string }> = {
  vocabulary: { label: 'Vocabulary', all: 'Show every word' },
  lesson: { label: 'Lessons', all: 'Show every lesson' },
  grammar: { label: 'Grammar', all: 'Show every rule' },
  reading: { label: 'Readings', all: 'Show every reading' },
  heart: { label: 'To learn by heart', all: 'Show every passage' },
  artwork: { label: 'Artwork', all: 'Show every work' },
};

/** How many results of a kind are shown before the learner asks for all of them. */
const FIRST = 4;

function HitLine({ hit, pack, ahead, here, onOpen }: { hit: Hit; pack: LoadedPack; ahead: boolean; here: boolean; onOpen: () => void }) {
  const where = here ? 'This lesson.' : hit.kind === 'lesson' ? `${hit.place}: ${hit.unitTitle}` : `${hit.lesson}. ${hit.place}.`;
  const words = (
    <span className="search-words">
      <span className="t-body">
        {hit.kind === 'vocabulary' ? (
          <>
            <span className="strong">{hit.main}</span> <span className="search-meaning">{hit.gloss}</span>
          </>
        ) : hit.kind === 'grammar' ? (
          <Prose>{hit.main}</Prose>
        ) : (
          hit.main
        )}
      </span>
      {hit.second && (
        <span className={hit.kind === 'heart' ? 't-gloss' : 't-body'}>
          <Prose>{hit.second}</Prose>
        </span>
      )}
      <span className="t-gloss">{where}</span>
    </span>
  );
  return (
    <button className={`search-hit${ahead ? ' ahead' : ''}`} onClick={onOpen}>
      {hit.art && <img className={hit.inLine ? 'in-line' : undefined} src={artUrl(pack, hit.art, 240)} alt="" />}
      {words}
    </button>
  );
}

/** What a search found, in groups. A result opens its lesson at the page it is on. */
export function SearchResults({
  pack,
  groups,
  ahead,
  here,
  onOpen,
}: {
  pack: LoadedPack;
  groups: HitGroup[];
  /** The lesson the search was made from. Its results say "This lesson." */
  here?: string;
  /** True for a section the learner has not reached. Its results are faint. */
  ahead: (sectionId: string) => boolean;
  onOpen: (sectionId: string, position: Position) => void;
}) {
  const [all, setAll] = useState<HitKind[]>([]);
  if (groups.length === 0) return <p className="t-gloss">Nothing was found.</p>;
  return (
    <div className="search-results">
      {groups.map((group) => {
        const whole = all.includes(group.kind) || group.hits.length <= FIRST;
        return (
          <section key={group.kind} className="search-group">
            <h2 className="t-label ruled">{NAMES[group.kind].label}</h2>
            {(whole ? group.hits : group.hits.slice(0, FIRST)).map((hit, index) => (
              <HitLine key={index} hit={hit} pack={pack} ahead={ahead(hit.sectionId)} here={hit.sectionId === here} onOpen={() => onOpen(hit.sectionId, hit.position)} />
            ))}
            {!whole && (
              <button className="quiet search-all" onClick={() => setAll((now) => [...now, group.kind])}>
                {NAMES[group.kind].all}
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}
