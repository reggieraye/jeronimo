import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PROVIDERS } from '../shared/providers';
import { SERVICES, type KeyChoice, type LoadedPack, type Profile, type Service } from '../shared/types';
import { readAnswers, settle, type Grade } from './grading';
import type { KeyVault } from './keys';
import { Services } from './services';
import type { Fetch } from './services/http';
import { ServiceError, type VoiceOffer } from './services/types';
import type { Store } from './store';

// Two checks that need real keys and a person's judgment, run from the command
// line. Each writes a page to the user data folder and opens it. Neither is
// part of the app or of the automated tests.

export interface Context {
  store: Store;
  services: Services;
  vault: KeyVault;
  fetcher: Fetch;
  packs: LoadedPack[];
  packsRoot: string;
  folder: string;
}

export interface GradingSet {
  /** Who checked the grades by hand, or null while they are only drafted. */
  verifiedBy: string | null;
  answers: { instruction: string; prompt: string; answer: string; right: boolean; note?: string }[];
}

/** Grades agree when at least this many of fifty match. */
export const AGREEMENT_NEEDED = 45;
const BATCH = 10;

export const html = (text: string) => text.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);

export function currentProfile(store: Store): Profile {
  const id = store.current();
  if (id === null) throw new Error('Create a profile in the app first.');
  return store.profile(id);
}

export function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${html(title)}</title><style>
body{margin:0;background:#f5ecd3;color:#2a2110;font:400 20px/30px 'Source Serif 4','Source Serif Pro',Georgia,serif}
main{max-width:1080px;margin:0 auto;padding:56px 40px 96px}
h1{font-size:40px;font-weight:400;line-height:1.15;margin:0 0 20px}
h2{font-size:26px;font-weight:600;line-height:1.25;margin:72px 0 12px}
p{margin:0 0 12px;max-width:66ch}
table{border-collapse:collapse;width:100%;margin-top:20px}
th{font:600 15px/1.4 'IBM Plex Sans','Helvetica Neue',sans-serif;text-align:left;border-bottom:1px solid #2a2110;padding:6px 16px 6px 0}
td{border-bottom:1px solid #d9bf73;padding:10px 16px 10px 0;vertical-align:top}
.quiet{color:#5a4a2e}.note{font-size:15px;line-height:1.5;color:#5a4a2e}.differs td{background:#ebddb4}
audio{height:36px;display:block}
</style></head><body><main>${body}</main></body></html>`;
}

export function save(folder: string, name: string, content: string): string {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, name);
  writeFileSync(path, content);
  return path;
}

/** Grades each language's fifty answers with the app's own grader, at standard strictness, and sets the results beside the grades given by hand. */
export async function checkGrading({ store, services, packs, packsRoot, folder }: Context): Promise<string> {
  const profile = currentProfile(store);
  const before = services.spent(profile.id);
  const parts: string[] = [];
  for (const pack of packs) {
    const path = join(packsRoot, pack.manifest.code, 'grading.json');
    if (!existsSync(path)) continue;
    const set = JSON.parse(readFileSync(path, 'utf8')) as GradingSet;
    const { name } = pack.manifest;
    const given: (Grade | undefined)[] = [];
    let problem = '';
    try {
      for (let i = 0; i < set.answers.length; i += BATCH) {
        const batch = set.answers.slice(i, i + BATCH);
        const readings = await services.call(profile.id, 'languageModel', (model) =>
          readAnswers(
            model,
            name,
            'B2',
            batch.map((a) => ({ instruction: a.instruction, prompt: a.prompt, answer: a.answer, samples: [], long: false })),
          ),
        );
        readings.forEach((reading, j) => (given[i + j] = settle(reading, 'standard')));
        console.log(`${name}: ${Math.min(i + BATCH, set.answers.length)} of ${set.answers.length}`);
      }
    } catch (error) {
      if (!(error instanceof ServiceError)) throw error;
      problem = error.message;
    }

    const agrees = (i: number) => given[i] !== undefined && (given[i].grade === 1) === set.answers[i]!.right;
    const agreed = set.answers.filter((_, i) => agrees(i)).length;
    const complete = given.filter(Boolean).length === set.answers.length;
    const rows = set.answers.map((a, i) => {
      const grade = given[i];
      const found = grade?.errors.map((e) => `${e.kind}: ${e.explanation.replace(/\*/g, '')}`).join(' ') ?? '';
      return `<tr${grade && !agrees(i) ? ' class="differs"' : ''}><td>${i + 1}</td><td><span class="quiet">${html(a.prompt)}</span><br>${html(a.answer)}</td><td>${a.right ? 'Right' : 'Wrong'}<div class="note">${html(a.note ?? '')}</div></td><td>${grade ? (grade.grade === 1 ? 'Right' : 'Wrong') : ''}<div class="note">${html(found)}</div></td></tr>`;
    });
    parts.push(`<h2>${html(name)}</h2>
<p>${
      complete
        ? `The model agrees with ${agreed} of ${set.answers.length} grades. At least ${AGREEMENT_NEEDED} are needed, so ${html(name)} ${agreed >= AGREEMENT_NEEDED ? 'passes' : 'does not pass'}.`
        : `The answers have not all been graded by the model. ${html(problem)}`
    }</p>
<p>${set.verifiedBy ? `The grades in the third column were checked by ${html(set.verifiedBy)}.` : 'The grades in the third column were drafted by Claude and have not been checked by a person. Until they are, this result is provisional. Note the number of any grade you would change.'}</p>
<table><thead><tr><th></th><th>Prompt and answer</th><th>Grade by hand</th><th>Grade by the model</th></tr></thead><tbody>${rows.join('')}</tbody></table>`);
  }
  const cost = services.spent(profile.id) - before;
  const body = `<h1>Grading Check</h1><p>Each answer is graded at standard strictness. Errors in spelling, accents, and punctuation are marked and do not lower a grade. Rows where the two grades differ are shaded.</p><p class="note">This check cost $${cost.toFixed(2)}.</p>${parts.join('')}`;
  return save(folder, 'grading.html', page('Grading Check', body));
}

/** One sentence per language, with sounds that tell the accents apart. */
const SAMPLES: Record<string, string> = {
  es: 'Ayer llovió mucho en la ciudad, así que nos quedamos en casa, hicimos café y charlamos hasta las diez.',
  de: 'Am Wochenende möchte ich gern in die Berge fahren, aber zuerst muss ich noch zwanzig Bücher einpacken.',
  pl: 'W sobotę rano poszliśmy na targ, kupiliśmy chleb, jabłka i pączki, a potem piliśmy herbatę w ogrodzie.',
};

/**
 * Reads the same sentence in every voice, for judging by ear. Where the keys
 * allow, each recording is also transcribed and its pronunciation scored, which
 * tries the two listening services as well. A key entered for any service of a
 * company that also sells voices is enough to hear them.
 */
export async function checkVoices({ store, services: chosen, vault, fetcher, packs, folder }: Context): Promise<string> {
  const profile = currentProfile(store);
  const before = chosen.spent(profile.id);
  const listens = (await chosen.provider(profile.id, 'speechToText')) !== null;
  const scores = (await chosen.provider(profile.id, 'pronunciation')) !== null;
  const keys = (await Promise.all(SERVICES.map((s) => vault.key(profile.id, s)))).filter((k): k is KeyChoice => k !== null);
  const providers = PROVIDERS.textToSpeech.flatMap(({ id, name }) => {
    const key = keys.find((k) => k.provider === id);
    return key ? [{ id, name, key }] : [];
  });
  if (providers.length === 0) throw new Error('Enter a text to speech key in Settings first.');
  const attempt = async (make: () => Promise<string>): Promise<string> => {
    try {
      return await make();
    } catch (error) {
      if (error instanceof ServiceError) return html(error.message);
      throw error;
    }
  };

  const parts: string[] = [];
  for (const { id: provider, name: company, key } of providers) {
    const services = new Services(store, { key: async (id: number, s: Service) => (s === 'textToSpeech' ? key : vault.key(id, s)) }, fetcher);
    for (const pack of packs) {
      const text = SAMPLES[pack.manifest.code];
      if (!text) continue;
      const rows: string[] = [];
      const offers = new Map<string, VoiceOffer[]>();
      for (const voice of pack.voices) {
        const { locale } = voice;
        const id = voice.ids[provider];
        if (!id) {
          // No voice has been chosen for this provider, so its own samples are offered instead.
          if (offers.has(locale)) continue;
          const heard = await attempt(async () => {
            offers.set(locale, await services.offers(profile.id, locale));
            return '';
          });
          // Only voices the provider marks with this accent are offered. It may answer with others, and the app passes over them too.
          const found = (offers.get(locale) ?? []).filter((o) => o.locale === locale);
          offers.set(locale, found);
          const shown = ['female', 'male'].flatMap((g) => found.filter((o) => o.gender.toLowerCase() === g && o.previewUrl).slice(0, 4));
          if (shown.length === 0) rows.push(`<tr><td>${html(voice.accent)}</td><td colspan="2">${heard || 'No voice was found for this accent.'}</td></tr>`);
          for (const offer of shown) {
            rows.push(`<tr><td>${html(voice.accent)}</td><td>${html(offer.name)}<div class="note">${html(offer.gender)}, ${html(offer.voice)}</div></td><td><audio controls preload="none" src="${html(offer.previewUrl!)}"></audio></td></tr>`);
          }
          continue;
        }
        const cell = await attempt(async () => {
          const audio = await services.call(profile.id, 'textToSpeech', (tts) => tts.speak({ text, voice: id, locale, format: 'wav' }));
          const notes: string[] = [];
          if (listens) {
            notes.push(await attempt(async () => `Transcribed as: ${html(await services.call(profile.id, 'speechToText', (stt) => stt.transcribe({ audio, locale })))}`));
          }
          if (scores) {
            notes.push(
              await attempt(async () => {
                const { overall } = await services.call(profile.id, 'pronunciation', (p) => p.score({ audio, reference: text, locale }));
                return `Pronunciation score: ${Math.round(overall)} of 100`;
              }),
            );
          }
          return `<audio controls src="data:audio/wav;base64,${audio.toString('base64')}"></audio>${notes.map((n) => `<div class="note">${n}</div>`).join('')}`;
        });
        rows.push(`<tr><td>${html(voice.accent)}</td><td>${html(voice.name)}<div class="note">${html(id)}</div></td><td>${cell}</td></tr>`);
        console.log(`${pack.manifest.name}: ${voice.name}`);
      }
      parts.push(`<h2>${html(pack.manifest.name)}: ${html(company)}</h2><p>${html(text)}</p><table><thead><tr><th>Accent</th><th>Voice</th><th>Recording</th></tr></thead><tbody>${rows.join('')}</tbody></table>`);
    }
  }
  const cost = chosen.spent(profile.id) - before;
  const body = `<h1>Voice Check</h1><p>Listen to each accent and note any voice that does not convince you. A country with no convincing voice is withdrawn.</p><p class="note">This check cost $${cost.toFixed(2)}.</p>${parts.join('')}`;
  return save(folder, 'voices.html', page('Voice Check', body));
}
