import { Dropdown } from '../parts/Dropdown';
import { useState } from 'react';
import type { Enrollment, LoadedPack } from '../../../shared/types';

/**
 * The learner's languages, in the order they were added. Every language pack
 * can be added, and each is removed with its own control. Where a pack offers
 * regional variants, the learner picks the one they prefer.
 */
export function LanguageEditor({
  packs,
  enrollments,
  onChange,
  confirmRemoval = false,
}: {
  packs: LoadedPack[];
  enrollments: Enrollment[];
  onChange: (enrollments: Enrollment[]) => void;
  /** In Settings a removal takes a second click, because it will discard progress. */
  confirmRemoval?: boolean;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  const packFor = (code: string) => packs.find((p) => p.manifest.code === code);
  const nameFor = (code: string) => packFor(code)?.manifest.name ?? code;

  const add = (code: string) => {
    const variant = packFor(code)?.manifest.variants?.[0]?.id ?? null;
    onChange([...enrollments, { code, variant }]);
  };
  const remove = (code: string) => {
    if (confirmRemoval && removing !== code) return setRemoving(code);
    setRemoving(null);
    onChange(enrollments.filter((e) => e.code !== code));
  };
  const setVariant = (code: string, variant: string) =>
    onChange(enrollments.map((e) => (e.code === code ? { ...e, variant } : e)));

  const available = packs
    .map((pack) => pack.manifest)
    .filter((manifest) => !enrollments.some((e) => e.code === manifest.code))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      {enrollments.map((enrollment) => {
        const manifest = packFor(enrollment.code)?.manifest;
        return (
          <div key={enrollment.code} className="choice">
            <span className="swatch" style={{ background: manifest?.palette.ink ?? 'var(--rule)' }} />
            <span className="t-body language-name">
              {nameFor(enrollment.code)}
            </span>
            {manifest?.variants && (
              <div className="accent">
              <span className="t-label">Accent</span>
              <Dropdown
                label={`Accent for ${manifest.name}`}
                value={enrollment.variant ?? manifest.variants[0]?.id ?? null}
                options={manifest.variants.map((variant) => ({ value: variant.id, label: variant.name }))}
                onChange={(variant) => setVariant(enrollment.code, variant)}
              />
              </div>
            )}
            <button type="button" className="quiet removal" onClick={() => remove(enrollment.code)} onBlur={() => setRemoving(null)}>
              {removing === enrollment.code ? 'Confirm removal' : 'Remove'}
            </button>
          </div>
        );
      })}
      {available.length > 0 && (
        <div className="choice">
          <Dropdown label="Add a language" value={null} placeholder="Add a language" options={available.map((manifest) => ({ value: manifest.code, label: manifest.name }))} onChange={add} stretch />
        </div>
      )}
    </div>
  );
}
