import { useEffect, useState, type CSSProperties } from 'react';
import { PLACEMENT_PARTS } from '../../../shared/placement';
import type { LanguageScores, LoadedPack, Profile } from '../../../shared/types';
import { bridge } from '../bridge';
import { Logotype } from '../parts/Logotype';
import { PronunciationGraph } from '../parts/PronunciationGraph';

const percent = (share: number) => `${Math.round(share * 100)}%`;

/**
 * Every score the app keeps, in one place. It is reached only from Settings,
 * and nothing else in the app points here or shows a score.
 */
export function Scores({ packs, profile, onBack, onHome }: { packs: LoadedPack[]; profile: Profile; onBack: () => void; onHome: () => void }) {
  const [languages, setLanguages] = useState<LanguageScores[] | null>(null);
  useEffect(() => void bridge().scores(profile.id).then(setLanguages), [profile.id]);

  return (
    <div className="theme">
      <div className="page">
        <div className="page-top">
          <button className="mark" onClick={onHome}>
            <Logotype />
          </button>
          <button className="quiet" onClick={onBack}>
            Back
          </button>
        </div>
        <div className="page-center" style={{ justifyContent: 'flex-start', paddingTop: 24 }}>
          <div className="column settings">
            <h1 className="t-section-title">Scores</h1>
            {languages?.length === 0 && <p className="t-body">Scores will appear here after your first test or conversation.</p>}
            {languages?.map((language) => {
              const pack = packs.find((p) => p.manifest.code === language.code)!;
              return (
                <section key={language.code} className="settings-group" style={{ '--ink': pack.manifest.palette.ink } as CSSProperties}>
                  <h2 className="t-rule-heading">{pack.manifest.name}</h2>
                  {language.placement && (
                    <div className="setting">
                      <p className="t-label">Placement test, {new Date(language.placement.at).toLocaleDateString('en-US', { dateStyle: 'long' })}</p>
                      <table className="scores">
                        <tbody>
                          {PLACEMENT_PARTS.map((part) => (
                            <tr key={part}>
                              <th scope="row" className="t-body">
                                {part[0]!.toUpperCase() + part.slice(1)}
                              </th>
                              <td className="t-body">Level {language.placement!.levels[part]}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {language.units.length > 0 && (
                    <div className="setting">
                      <table className="scores">
                        <tbody>
                          {language.units.map((unit) => (
                            <tr key={`${unit.level} ${unit.number}`}>
                              <th scope="row" className="t-body">
                                Level {unit.level}, Unit {unit.number}: {unit.title}
                              </th>
                              <td className="t-body">{percent(unit.score)}</td>
                            </tr>
                          ))}
                          {language.course !== null && (
                            <tr className="total">
                              <th scope="row" className="t-body">
                                Whole course
                              </th>
                              <td className="t-body">{percent(language.course)}</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {language.course === null && <p className="t-gloss">The whole course is scored once three of its sections have been tested.</p>}
                    </div>
                  )}
                  {language.pronunciation.length > 0 && (
                    <div className="setting">
                      <p className="t-label">Pronunciation in conversation, out of 100</p>
                      {language.pronunciation.length > 1 ? (
                        <PronunciationGraph points={language.pronunciation} />
                      ) : (
                        <p className="t-body">{language.pronunciation[0]!.score} in your first conversation. A graph begins with the second.</p>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
