import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadPacks, PackShelf, resolvePackFile, resolvePicture } from '../src/main/packs';
import { locate, outline, placeName } from '../src/shared/course';
import { validatePack } from '../src/shared/validate';
import { promptsInEnglish, tokenize } from '../src/shared/tokens';

const root = join(__dirname, '..', 'packs');
const packs = loadPacks(root);

describe('language packs', () => {
  it('offers exactly the nine languages, each a plain folder', () => {
    expect(packs.map((p) => p.manifest.code)).toEqual(['ar', 'de', 'es', 'fr', 'it', 'pl', 'ru', 'uk', 'zh']);
  });

  it('gives every language its own ink', () => {
    const inks = packs.map((p) => p.manifest.palette.ink.toUpperCase());
    expect(new Set(inks).size).toBe(inks.length);
  });

  it.each(packs.map((p) => [p.manifest.code, p] as const))('%s is well formed', (_code, pack) => {
    expect(validatePack(pack)).toEqual([]);
  });

  it.each(packs.map((p) => [p.manifest.code, p] as const))('%s has every art file it names', (code, pack) => {
    for (const art of pack.art) expect(existsSync(join(root, code, art.file)), art.file).toBe(true);
  });

  it.each(packs.map((p) => [p.manifest.code, p] as const))('%s keeps a dictionary form, and no meaning, in the lemma of a gloss', (_code, pack) => {
    // An author once wrote the two fields of every gloss the wrong way round, and the hover showed the dictionary form as the meaning.
    const swapped = Object.entries(pack.glosses).filter(([, entry]) => entry.lemma !== undefined && (/[(:;]/.test(entry.lemma) || entry.lemma.split(' ').length > 4));
    expect(swapped.map(([form]) => form)).toEqual([]);
  });

  it('glosses every word of the German graded reading', () => {
    const german = packs.find((p) => p.manifest.code === 'de')!;
    const skip = new Set(['der', 'die', 'das', 'ein', 'eine', 'es']);
    const missing = new Set<string>();
    for (const part of german.sections[0]!.parts) {
      for (const block of part.pages.flatMap((page) => page.blocks)) {
        if (block.type !== 'reading') continue;
        for (const text of [block.title, ...block.paragraphs]) {
          for (const token of tokenize(text)) {
            const word = token.text.toLowerCase();
            if (token.word && !skip.has(word) && !german.glosses[word]) missing.add(word);
          }
        }
      }
    }
    expect([...missing]).toEqual([]);
  });

  it('places every German section in a level and a unit', () => {
    const german = packs.find((p) => p.manifest.code === 'de')!;
    const levels = outline(german);
    expect(levels.map((l) => l.level)).toEqual(['A1', 'A2']);
    expect(levels[0]!.units.map((u) => u.number)).toEqual([1, 2, 3, 4, 5]);
    // A written section is listed under the title in its own file; one still to be written has no id.
    const nouns = german.sections.find((s) => s.id === 'nouns-and-gender')!;
    expect(levels[0]!.units[1]!.sections[0]).toEqual({ title: nouns.title, id: nouns.id, draft: false, review: false });
    expect(levels[0]!.units[0]!.sections.map((s) => s.id)).toEqual(['vowels-and-umlauts', 'consonants', 'devoicing-and-stress', 'unit-a1-1-review']);
    // The review test closes the unit and is not counted among its lessons.
    expect(levels[0]!.units[0]!.sections.at(-1)).toMatchObject({ title: 'Review Test', review: true });
    expect(locate(german, 'consonants')).toMatchObject({ unit: 1, units: 5, lesson: 2, lessons: 3 });
    expect(locate(german, 'unit-a1-1-review')).toMatchObject({ unit: 1, lesson: 0, lessons: 3 });
    expect(levels[0]!.units[1]!.sections.map((s) => s.id)).toEqual(['nouns-and-gender', 'present-tense', 'word-order-and-questions', 'unit-a1-2-review']);
    // Every section of A1 is written.
    expect(levels[0]!.units.flatMap((u) => u.sections).every((s) => s.id !== null)).toBe(true);
    const place = locate(german, nouns.id)!;
    expect(placeName(place)).toBe('Level A1, Unit 2');
    expect(place.unitTitle).toBe('Nouns and Verbs');
  });

  it('reports a course whose levels are out of order or whose units are empty', () => {
    const broken = structuredClone(packs.find((p) => p.manifest.code === 'de')!);
    broken.manifest.course = [
      { level: 'A2', units: [{ title: 'One', sections: [{ title: 'A Section' }] }] },
      { level: 'A1', units: [{ title: '', sections: [] }] },
    ];
    const problems = validatePack(broken).join('\n');
    expect(problems).toContain('levels of the course must be in order');
    expect(problems).toContain('a unit has no title');
    expect(problems).toContain('needs at least one section');
  });

  it('reports a pack that breaks the rules', () => {
    const broken = structuredClone(packs.find((p) => p.manifest.code === 'de')!);
    broken.manifest.palette.paper = '#000000';
    broken.art[0]!.caption = ['Only one line', ''];
    broken.art[1]!.caption = ['A caption that goes on and on, naming the place, the maker, the engraver, the book, and the year', 'A book'];
    broken.sections[0]!.parts.pop();
    const sounds = broken.sections.find((s) => s.id === 'consonants')!.parts.find((p) => p.kind === 'grammar')!.pages[0]!.blocks;
    sounds.push(sounds.splice(sounds.findIndex((b) => b.type === 'say'), 1)[0]!);
    const problems = validatePack(broken).join('\n');
    expect(problems).toContain('paper must not be black');
    expect(problems).toContain('caption must have two lines');
    expect(problems).toContain('would take two lines');
    expect(problems).toContain('parts must be exactly');
    expect(problems).toContain('words to hear and say must come before the pairs to tell apart');
  });

  it('refuses a file path that leaves the packs folder', () => {
    expect(resolvePackFile(root, 'de/pack.json')).not.toBeNull();
    expect(resolvePackFile(root, '../package.json')).toBeNull();
  });

  it('finds a picture as AVIF where the app carries it so, and its small copy', () => {
    const staged = mkdtempSync(join(tmpdir(), 'packs-'));
    mkdirSync(join(staged, 'pl/art/small/640'), { recursive: true });
    writeFileSync(join(staged, 'pl/art/storks.avif'), '');
    writeFileSync(join(staged, 'pl/art/small/640/storks.avif'), '');
    expect(resolvePicture(staged, 'pl/art/storks.jpg')).toEqual({ file: join(staged, 'pl/art/storks.avif'), small: false });
    expect(resolvePicture(staged, 'pl/art/storks.jpg', 640)).toEqual({ file: join(staged, 'pl/art/small/640/storks.avif'), small: true });
    // A narrower request is served by the same small copy, and a wider one by the whole picture.
    expect(resolvePicture(staged, 'pl/art/storks.jpg', 320)).toEqual({ file: join(staged, 'pl/art/small/640/storks.avif'), small: true });
    expect(resolvePicture(staged, 'pl/art/storks.jpg', 1200)).toEqual({ file: join(staged, 'pl/art/storks.avif'), small: false });
    expect(resolvePicture(staged, 'pl/art/missing.jpg')).toBeNull();
    expect(resolvePicture(staged, '../outside.jpg', 640)).toBeNull();
    expect(resolvePackFile(root, 'de/../../package.json')).toBeNull();
  });
});

describe('space', () => {
  it('separates things only by the named distances', () => {
    const css = readFileSync(join(__dirname, '..', 'src/renderer/src/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const loose = [...css.matchAll(/^\s*((?:margin|padding|(?:row-|column-)?gap)[a-z-]*):\s*([^;]+);/gm)]
      .filter(([, , value]) => !/^(0|auto|\s|var\(--space-[a-z]+\)|calc\([^;]*var\(--space-[a-z]+\)[^;]*\))+$/.test(value!))
      .map(([, name, value]) => `${name}: ${value}`);
    // A tick is centered on its place by half its own width.
    expect(loose).toEqual(['margin-left: -1px']);
  });
});

describe('tokenize', () => {
  it('separates words, punctuation, and emphasis', () => {
    expect(tokenize('*der* Tisch, *die* Tische')).toEqual([
      { text: 'der', word: true, strong: true },
      { text: ' ', word: false, strong: false },
      { text: 'Tisch', word: true, strong: false },
      { text: ', ', word: false, strong: false },
      { text: 'die', word: true, strong: true },
      { text: ' ', word: false, strong: false },
      { text: 'Tische', word: true, strong: false },
    ]);
  });

  it('keeps umlauts, eszett, and Cyrillic inside a word', () => {
    expect(tokenize('Geißlein Bücher стол').filter((t) => t.word).map((t) => t.text)).toEqual(['Geißlein', 'Bücher', 'стол']);
  });
});

describe('letters that need a held key', () => {
  it('finds each one and the key to hold, and passes over plain letters', async () => {
    const { heldLetters, listed, optionMarks } = await import('../src/shared/typing');
    expect(heldLetters(['Ich heiße Jörg.', 'Fünf Äpfel'])).toEqual([
      { letter: 'ß', key: 's' },
      { letter: 'ö', key: 'o' },
      { letter: 'ü', key: 'u' },
      { letter: 'ä', key: 'a' },
    ]);
    expect(heldLetters(['El niño comió.']).map((l) => l.key)).toEqual(['n', 'o']);
    expect(heldLetters(['Guten Tag, Anna!'])).toEqual([]);
    expect(listed(['ä', 'ö', 'ß'])).toBe('ä, ö, or ß');
    expect(optionMarks(['¡Hola! ¿Cómo te llamas?']).map((m) => m.mark)).toEqual(['¡', '¿']);
    expect(optionMarks(['Guten Tag!'])).toEqual([]);
  });
});

describe('prompts in English', () => {
  // Every exercise that says "Translate into <the language>" has English prompts, and every one that says "Translate into English" has not.
  const exercises = packs.flatMap((pack) =>
    pack.sectionsInEnglish.flatMap((section) =>
      section.parts.flatMap((part) =>
        part.pages.flatMap((page) =>
          page.blocks.flatMap((block) => (block.type === 'exercise' ? [{ where: `${pack.manifest.code} ${section.id}`, name: pack.manifest.name, block }] : [])),
        ),
      ),
    ),
  );

  it('are told from prompts in the language', () => {
    const wrong: string[] = [];
    for (const { where, name, block } of exercises) {
      const prompts = block.prompts.filter((p) => !p.target).map((p) => p.prompt);
      if (prompts.length === 0) continue;
      const found = promptsInEnglish(prompts);
      if (block.instruction.startsWith(`Translate into ${name}`) && !found) wrong.push(`${where}: taken for the language: ${prompts[0]}`);
      if (block.instruction.startsWith('Translate into English') && found) wrong.push(`${where}: taken for English: ${prompts[0]}`);
    }
    expect(wrong).toEqual([]);
  });

  it('leave a prompt in the language alone when it has a word of English in brackets', () => {
    expect(promptsInEnglish(['t_ (you)', 'trz_ (three)', 'm_asto (city)', 'do w_dzenia'])).toBe(false);
    expect(promptsInEnglish(['Good evening!', 'What’s your name?', 'Where are you from?', 'nine, ten, eleven, twelve'])).toBe(true);
  });
});

describe('the shelf of packs', () => {
  const shelf = new PackShelf(root);

  it('knows every language without its lessons, and reads a course whole when it is wanted', () => {
    const light = shelf.light();
    expect(light.map((p) => p.manifest.code)).toEqual(packs.map((p) => p.manifest.code));
    expect(light.every((p) => p.sections.length === 0 && p.items.length === 0 && Object.keys(p.glosses).length === 0)).toBe(true);
    // The tile, the list of languages, and Settings need these.
    const polish = light.find((p) => p.manifest.code === 'pl')!;
    expect(polish.art.some((a) => a.id === polish.manifest.tile?.art)).toBe(true);
    expect(polish.placement).toBeDefined();

    const whole = shelf.whole('pl')!;
    expect(whole.sections.length).toBe(packs.find((p) => p.manifest.code === 'pl')!.sections.length);
    expect(shelf.whole('pl')).toBe(whole);
    expect(shelf.whole('xx')).toBeUndefined();
    expect(shelf.wholeOf(['pl', 'de', 'pl']).map((p) => p.manifest.code)).toEqual(['de', 'pl']);
  });
});
