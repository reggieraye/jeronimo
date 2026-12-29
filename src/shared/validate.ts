import { isReviewTest, ITEM_TYPES, PART_KINDS, SKILLS, type LoadedPack, type PackPlacement, type Voice } from './types';
import { LEVELS } from './levels';

const HEX = /^#[0-9A-Fa-f]{6}$/;
const PALETTE_KEYS = ['ink', 'paper', 'rule', 'tint', 'track', 'text', 'muted', 'onInk', 'contrast'] as const;

/** Checks a loaded pack and returns every problem found. An empty list means the pack is sound. */
/** The most characters the first line of a caption may have. It is shown under the picture, on one line. */
export const CAPTION_LENGTH = 89;

export function validatePack(pack: LoadedPack): string[] {
  const problems: string[] = [];
  const m = pack.manifest;
  const where = `pack ${m.code ?? '(no code)'}`;

  if (!m.code || !/^[a-z]{2,3}$/.test(m.code)) problems.push(`${where}: code must be a two- or three-letter language code`);
  if (!m.name) problems.push(`${where}: name is missing`);
  if (!['active', 'dormant', 'planned'].includes(m.status)) problems.push(`${where}: status must be active, dormant, or planned`);
  if ((m.variants?.length ?? 0) > 8) problems.push(`${where}: a language offers at most eight variants`);
  if (m.letters !== undefined && (typeof m.letters !== 'string' || [...m.letters].length > 16 || m.letters !== m.letters.toLowerCase())) problems.push(`${where}: letters must be at most sixteen letters in lower case`);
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
    // Measured in the caption's own type: 89 characters is the most that always fits one line of the text column.
    if (art.caption?.[0] && art.caption[0].length > CAPTION_LENGTH) {
      problems.push(`${at}: the first line of the caption has more than ${CAPTION_LENGTH} characters, and would take two lines`);
    }
    for (const field of ['file', 'maker', 'year', 'source', 'publicDomainBasis'] as const) {
      if (!art[field]) problems.push(`${at}: ${field} is missing`);
    }
  }

  if (m.tile) {
    if (!artIds.has(m.tile.art)) problems.push(`${where}: tile art "${m.tile.art}" is not in the art records`);
    const focus = m.tile.focus;
    if (!Array.isArray(focus) || focus.length !== 2 || focus.some((n) => typeof n !== 'number' || n < 0 || n > 100)) {
      problems.push(`${where}: tile focus must be two percentages`);
    }
  }

  if (m.dictionary && !m.dictionary.urlTemplate.startsWith('https://')) {
    problems.push(`${where}: dictionary address must use https`);
  }
  if (m.dictionary && !m.dictionary.urlTemplate.includes('{word}')) {
    problems.push(`${where}: dictionary address must contain {word}`);
  }

  for (const pattern of Object.values(m.speakerCues ?? {}).flat()) {
    try {
      new RegExp(pattern ?? '', 'u');
    } catch {
      problems.push(`${where}: the speaker cue "${pattern}" is not a pattern`);
    }
  }
  const variantIds = (m.variants ?? []).map((v) => v.id);
  if (new Set(variantIds).size !== variantIds.length) problems.push(`${where}: variant ids must be unique`);
  for (const variant of m.variants ?? []) {
    if (!variant.id || !variant.name) problems.push(`${where}: every variant needs an id and a name`);
  }

  for (const [word, entry] of Object.entries(pack.glosses)) {
    if (!entry.gloss) problems.push(`${where}: gloss for "${word}" is empty`);
    if (word !== word.toLowerCase()) problems.push(`${where}: gloss key "${word}" must be lowercase`);
  }

  const levelNames = LEVELS.map((l) => l.name as string);

  let levelAt = -1;
  for (const level of m.course ?? []) {
    const index = levelNames.indexOf(level.level);
    if (index < 0) problems.push(`${where}: unknown level "${level.level}" in the course`);
    else if (index <= levelAt) problems.push(`${where}: the levels of the course must be in order, each once`);
    levelAt = Math.max(levelAt, index);
    if (!level.units?.length) problems.push(`${where}, level ${level.level}: needs at least one unit`);
    for (const unit of level.units ?? []) {
      if (!unit.title) problems.push(`${where}, level ${level.level}: a unit has no title`);
      if (!unit.sections?.length) problems.push(`${where}, unit "${unit.title}": needs at least one section`);
      for (const ref of unit.sections ?? []) {
        if (!ref.title) problems.push(`${where}, unit "${unit.title}": a section has no title`);
      }
    }
  }
  if (!Array.isArray(m.course)) problems.push(`${where}: the course is missing`);

  for (const voice of pack.voices) {
    const at = `${where}, voice ${voice.name}`;
    if (!voice.name || !voice.accent) problems.push(`${at}: needs a name and an accent`);
    if (!variantIds.includes(voice.variant)) problems.push(`${at}: variant "${voice.variant}" is not in the manifest`);
    if (!/^[a-z]{2,3}-[A-Z]{2}$/.test(voice.locale ?? '')) problems.push(`${at}: locale must be a language and a region, like es-MX`);
    if (!['female', 'male'].includes(voice.gender)) problems.push(`${at}: gender must be female or male`);
    if (voice.figure) {
      const { art, eyes, mouth } = voice.figure;
      if (!artIds.has(art)) problems.push(`${at}: figure "${art}" is not in the art records`);
      const spots = [...(eyes ?? []), mouth];
      const inside = (n: unknown) => typeof n === 'number' && n > 0 && n < 100;
      if (!eyes?.length || eyes.length > 2 || spots.some((s) => !s || ![s.x, s.y, s.rx, s.ry].every(inside))) problems.push(`${at}: a figure needs one or two eyes and a mouth, in percentages`);
    }
  }

  if (pack.placement) problems.push(...validatePlacement(pack.placement, pack.voices).map((problem) => `${where}, placement test: ${problem}`));

  const itemIds = new Set<string>();
  const sectionIds = new Set(pack.sections.map((s) => s.id));
  for (const item of pack.items) {
    const at = `${where}, item ${item.id}`;
    if (!item.id || itemIds.has(item.id)) problems.push(`${at}: id is missing or repeated`);
    itemIds.add(item.id);
    if (!ITEM_TYPES.includes(item.type)) problems.push(`${at}: unknown type "${item.type}"`);
    if (!levelNames.includes(item.level)) problems.push(`${at}: unknown level "${item.level}"`);
    if (!(item.rank >= 1)) problems.push(`${at}: rank must be 1 or more`);
    if (!sectionIds.has(item.section)) problems.push(`${at}: section "${item.section}" is not in the pack`);
    const skills = Object.keys(item.cards ?? {});
    if (skills.length === 0) problems.push(`${at}: needs at least one card`);
    for (const skill of skills) {
      if (!(SKILLS as readonly string[]).includes(skill)) problems.push(`${at}: unknown skill "${skill}"`);
      const card = item.cards[skill as (typeof SKILLS)[number]]!;
      if (!card.instruction || !card.prompt || !card.answers?.length || card.answers.some((a) => !a)) {
        problems.push(`${at}, ${skill}: needs an instruction, a prompt, and at least one answer`);
      }
    }
  }
  for (const item of pack.items) {
    for (const needed of item.requires ?? []) {
      if (!itemIds.has(needed)) problems.push(`${where}, item ${item.id}: requires "${needed}", which is not in the pack`);
    }
  }

  const countOf = (value: unknown): number => (typeof value === 'object' && value !== null ? Object.values(value).reduce((n: number, v) => n + countOf(v), 1) : 1);
  pack.sections.forEach((section, i) => {
    // One version may say nothing the other leaves out. A rule has an id only in so far as it has two headings.
    if (countOf(section) !== countOf(pack.sectionsInEnglish[i])) problems.push(`${where}, section ${section.id}: the two versions of its course text do not match`);
  });
  for (const section of pack.sections) {
    const at = `${where}, section ${section.id}`;
    if (!section.title) problems.push(`${at}: title is missing`);
    const kinds = section.parts.map((p) => p.kind).join(',');
    if (kinds !== PART_KINDS.join(',') && !isReviewTest(section)) problems.push(`${at}: parts must be exactly ${PART_KINDS.join(', ')}, in that order, or a test alone`);
    if (section.passMark !== undefined && !(section.passMark >= 50 && section.passMark <= 100)) problems.push(`${at}: the passing mark must be from 50 to 100`);
    // Reaching the last page of the test is what hands it in.
    const last = section.parts.at(-1)?.pages.at(-1)?.blocks.map((b) => b.type).join();
    if (last !== 'fixlist') problems.push(`${at}: the last page of the test must hold its result and nothing else`);
    for (const part of section.parts) {
      if (!part.title) problems.push(`${at}, ${part.kind}: title is missing`);
      if (!part.pages?.length) problems.push(`${at}, ${part.kind}: needs at least one page`);
      for (const page of part.pages ?? []) {
        // The ear is asked to tell two sounds apart only after it has heard them in words.
        const kinds = (page.blocks ?? []).map((b) => b.type);
        if (kinds.includes('sounds') && !kinds.slice(0, kinds.indexOf('sounds')).includes('say')) {
          problems.push(`${at}, ${part.kind}: words to hear and say must come before the pairs to tell apart`);
        }
        if (!page.blocks?.length) problems.push(`${at}, ${part.kind}: every page needs at least one block`);
        for (const block of page.blocks ?? []) {
          if (block.type === 'art' && !artIds.has(block.art)) {
            problems.push(`${at}, ${part.kind}: art "${block.art}" is not in the art records`);
          }
          if ((block.type === 'items' || block.type === 'reading') && block.picture && !artIds.has(block.picture)) {
            problems.push(`${at}, ${part.kind}: picture "${block.picture}" is not in the art records`);
          }
          if (block.type === 'exercise') {
            for (const prompt of block.prompts) {
              if (block.fixed && !prompt.answers?.length) problems.push(`${at}, ${part.kind}: "${prompt.prompt}" is in a fixed exercise and needs its answers`);
              for (const id of prompt.items ?? []) {
                if (!itemIds.has(id)) problems.push(`${at}, ${part.kind}: "${prompt.prompt}" names item "${id}", which is not in the pack`);
              }
            }
          }
          if (block.type === 'speaking') {
            if (!block.brief || !block.scenario) problems.push(`${at}, ${part.kind}: needs a scenario and a brief`);
            if (!pack.voices.some((v) => v.name === block.persona)) problems.push(`${at}, ${part.kind}: "${block.persona}" is not among the voices`);
            if (!block.items?.length) problems.push(`${at}, ${part.kind}: needs the items the conversation calls for`);
            for (const id of block.items ?? []) if (!itemIds.has(id)) problems.push(`${at}, ${part.kind}: item "${id}" is not in the pack`);
          }
          if (block.type === 'retelling' && (!block.instruction || !block.minutes?.length || block.minutes.length > 2 || block.minutes.some((m, i, all) => !(m > 0) || (i > 0 && m >= all[i - 1]!)))) {
            problems.push(`${at}, ${part.kind}: a story is retold at most twice, in less time the second time`);
          }
          if (block.type === 'sounds' && (!block.instruction || !block.pairs?.length || block.pairs.some((pair) => pair.options?.length !== 2 || pair.options[0] === pair.options[1] || !(pair.says in pair.options)))) {
            problems.push(`${at}, ${part.kind}: each pair of sounds needs two different words, one of them marked as the one said`);
          }
          if (block.type === 'say' && (!block.instruction || !block.words?.length || block.words.some((w) => !w.word || (!w.gloss && !w.word.includes(' '))))) {
            problems.push(`${at}, ${part.kind}: each word to say needs its meaning`);
          }
          if (block.type === 'listening' && ((!block.text?.length && part.kind !== 'test') || !block.dictation?.length)) {
            problems.push(`${at}, ${part.kind}: needs a text to read aloud and sentences for dictation`);
          }
        }
      }
    }
  }

  return problems;
}

/** In words. Tests of this kind keep to about 19 syllables, beyond which most learners cannot go whatever their level. */
const LONGEST_REPEATED = 10;
/** The same limit for a sentence in Chinese characters. */
const LONGEST_REPEATED_HAN = 14;

function validatePlacement(p: PackPlacement, voices: Voice[]): string[] {
  const problems: string[] = [];
  for (const { name: level } of LEVELS) {
    if (!p.words?.[level]?.length) problems.push(`level ${level} needs words`);
    if (!p.dictation?.[level]) problems.push(`level ${level} needs a sentence for dictation`);
    if (!p.repeats?.[level]?.length) problems.push(`level ${level} needs sentences to repeat`);
    for (const sentence of p.repeats?.[level] ?? []) {
      // Chinese writes no spaces, so its sentences are measured in characters.
      const han = sentence.match(/\p{Script=Han}/gu)?.length ?? 0;
      if (sentence.split(/\s+/).length > LONGEST_REPEATED || han > LONGEST_REPEATED_HAN) problems.push(`"${sentence}" is too long to repeat, and would test memory more than the language`);
    }
    if (!p.translations?.[level]?.length || p.translations[level].some((t) => !t.prompt || !t.answers?.length)) {
      problems.push(`level ${level} needs sentences to translate, each with an answer`);
    }
    for (const kind of ['passages', 'recordings'] as const) {
      const text = p[kind]?.[level];
      if (!text?.text?.length || !text.questions?.length) {
        problems.push(`level ${level} needs a text and questions in ${kind}`);
        continue;
      }
      for (const q of text.questions) {
        if (!q.question || new Set(q.options).size !== 4 || !(q.answer in q.options)) problems.push(`"${q.question}" needs four different answers, one of them marked as right`);
      }
    }
  }
  const words = [...Object.values(p.words ?? {}).flat(), ...(p.invented ?? [])];
  if (new Set(words).size !== words.length) problems.push('a word is listed twice');
  if (!p.invented?.length) problems.push('needs invented words');
  if (!p.message) problems.push('needs the instruction for the message');
  if (!p.conversation?.scenario || !p.conversation.brief) problems.push('needs a scenario and a brief for the conversation');
  if (!voices.some((v) => v.name === p.conversation?.persona)) problems.push(`"${p.conversation?.persona}" is not among the voices`);
  return problems;
}
