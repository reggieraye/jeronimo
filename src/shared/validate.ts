import { PART_KINDS, type LoadedPack } from './types';

const HEX = /^#[0-9A-Fa-f]{6}$/;
const PALETTE_KEYS = ['ink', 'paper', 'rule', 'tint', 'track', 'text', 'muted', 'onInk', 'contrast'] as const;

/** Checks a loaded pack and returns every problem found. An empty list means the pack is sound. */
export function validatePack(pack: LoadedPack): string[] {
  const problems: string[] = [];
  const m = pack.manifest;
  const where = `pack ${m.code ?? '(no code)'}`;

  if (!m.code || !/^[a-z]{2,3}$/.test(m.code)) problems.push(`${where}: code must be a two- or three-letter language code`);
  if (!m.name) problems.push(`${where}: name is missing`);
  if (m.status !== 'active' && m.status !== 'dormant') problems.push(`${where}: status must be active or dormant`);
  if (!m.license) problems.push(`${where}: license is missing`);

  for (const key of PALETTE_KEYS) {
    if (!HEX.test(m.palette?.[key] ?? '')) problems.push(`${where}: palette.${key} must be a six-digit hex color`);
  }
  // No screen has a black background.
  if (m.palette?.paper && /^#0{6}$/i.test(m.palette.paper)) problems.push(`${where}: paper must not be black`);

  const artIds = new Set<string>();
  for (const art of pack.art) {
    const at = `${where}, art ${art.id}`;
    if (artIds.has(art.id)) problems.push(`${at}: duplicate id`);
    artIds.add(art.id);
    if (!Array.isArray(art.caption) || art.caption.length !== 2 || !art.caption[0] || !art.caption[1]) {
      problems.push(`${at}: caption must have two lines`);
    }
    for (const field of ['file', 'maker', 'year', 'source', 'publicDomainBasis'] as const) {
      if (!art[field]) problems.push(`${at}: ${field} is missing`);
    }
  }

  if (!artIds.has(m.tile?.art)) problems.push(`${where}: tile art "${m.tile?.art}" is not in the art records`);
  const focus = m.tile?.focus;
  if (!Array.isArray(focus) || focus.length !== 2 || focus.some((n) => typeof n !== 'number' || n < 0 || n > 100)) {
    problems.push(`${where}: tile focus must be two percentages`);
  }

  if (m.dictionary && !m.dictionary.urlTemplate.startsWith('https://')) {
    problems.push(`${where}: dictionary address must use https`);
  }
  if (m.dictionary && !m.dictionary.urlTemplate.includes('{word}')) {
    problems.push(`${where}: dictionary address must contain {word}`);
  }

  for (const [word, entry] of Object.entries(pack.glosses)) {
    if (!entry.gloss) problems.push(`${where}: gloss for "${word}" is empty`);
    if (word !== word.toLowerCase()) problems.push(`${where}: gloss key "${word}" must be lowercase`);
  }

  for (const section of pack.sections) {
    const at = `${where}, section ${section.id}`;
    if (!section.title) problems.push(`${at}: title is missing`);
    const kinds = section.parts.map((p) => p.kind).join(',');
    if (kinds !== PART_KINDS.join(',')) problems.push(`${at}: parts must be exactly ${PART_KINDS.join(', ')}, in that order`);
    for (const part of section.parts) {
      if (!part.short || !part.phrase) problems.push(`${at}, ${part.kind}: short and phrase are required`);
      if (!part.pages?.length) problems.push(`${at}, ${part.kind}: needs at least one page`);
      for (const page of part.pages ?? []) {
        if (page.type === 'art' && !artIds.has(page.art)) {
          problems.push(`${at}, ${part.kind}: art "${page.art}" is not in the art records`);
        }
      }
    }
  }

  return problems;
}
