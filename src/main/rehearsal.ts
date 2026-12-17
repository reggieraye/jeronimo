import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import type { Conversation, LoadedPack } from '../shared/types';
import { Speech } from './audio';
import { currentProfile, html, page, save, type Context } from './checks';
import { Conversations } from './conversation';
import { Engine } from './engine';
import { Recordings } from './recordings';
import { Services } from './services';
import { wavSeconds } from './services/wav';
import { Store } from './store';

// A conversation with real services and a stand-in for the learner, who speaks
// with another voice and makes errors decided in advance. It shows how many of
// them the feedback finds, what it marks that was right, and what a
// conversation costs. Nothing in it touches the learner's own record but the
// spending.

interface Planted {
  /** Said exactly as written. */
  wrong: string;
  /** A piece of the sentence put right, by which the correction is recognized. */
  right: RegExp;
  note: string;
}

const PLANTED: Planted[] = [
  { wrong: 'Lo presté mi taladro a mi primo', right: /\ble presté mi taladro/i, note: 'lo for le' },
  { wrong: 'Le lo pedí dos veces', right: /\bse lo pedí/i, note: 'le lo for se lo' },
  { wrong: 'Espero que me lo devuelve pronto', right: /espero que me lo devuelva/i, note: 'indicative after esperar que' },
  { wrong: 'Cuando lo veo mañana, se lo voy a decir', right: /cuando lo vea/i, note: 'indicative after cuando, of the future' },
  { wrong: 'La problema es que me da pena', right: /\bel problema/i, note: 'gender of problema' },
  { wrong: 'Si tendría más tiempo, iría a su casa', right: /si tuvi(era|ese)/i, note: 'conditional after si' },
  { wrong: 'Yo soy cansado de esperar', right: /estoy cansad/i, note: 'ser for estar' },
  { wrong: 'Realicé que ya no tenía mi taladro', right: /me di cuenta/i, note: 'realizar for darse cuenta' },
  { wrong: 'Es importante que hablas con él', right: /que hables/i, note: 'indicative after es importante que' },
  { wrong: 'Me gusta los vecinos tranquilos', right: /me gustan/i, note: 'agreement of gustar' },
];
/** Every third turn has no planted error. Lucía should say goodbye before this many have passed. */
const TURNS = 22;

const line = {
  type: 'object',
  additionalProperties: false,
  required: ['say'],
  properties: { say: { type: 'string' } },
};

export async function checkConversation({ store: own, vault, fetcher, packs, folder }: Context): Promise<string> {
  const profile = currentProfile(own);
  const pack: LoadedPack = packs.find((p) => p.manifest.code === 'es')!;
  const section = pack.sections.find((s) => s.id === 'object-pronouns')!;
  const place = mkdtempSync(join(tmpdir(), 'jeronimo-rehearsal-'));
  const store = new Store(':memory:');
  const { id } = store.createProfile({ name: 'Rehearsal', enrollments: [{ code: 'es', variant: 'mx' }], monthlyLimit: 5 });
  // Azure voices the rehearsal when text to speech has no working key, as in the voice check.
  const azure = (await Promise.all((['textToSpeech', 'speechToText', 'pronunciation'] as const).map((s) => vault.key(profile.id, s)))).find((k) => k?.provider === 'azure');
  const services = new Services(store, { key: async (_id, service) => (service === 'textToSpeech' && azure ? azure : vault.key(profile.id, service)) }, fetcher);
  const recordings = new Recordings(place);
  const engine = new Engine(store, () => packs);
  const conversations = new Conversations(store, () => packs, services, new Speech(join(place, 'audio'), services), recordings, engine);
  const learner = pack.voices.find((v) => v.name === 'Diego')!;

  let spoken = 0;
  const waits: number[] = [];
  let result: Conversation;
  const scripted: string[] = [];
  try {
    const first = await conversations.start(id, 'es', section.id, new Date());
    if ('problem' in first) throw new Error(first.problem);
    const said = [`Lucía: ${first.ok.text}`];
    const conversation = first.ok.conversation;
    const planted = [...PLANTED];
    for (let turn = 0; turn < TURNS; turn += 1) {
      const error = turn % 3 === 2 ? undefined : planted.shift();
      const { say } = (await services.call(id, 'languageModel', (model) =>
        model.ask({
          system:
            'You play a person talking with a friend, Lucía, in Mexican Spanish. You once lent your drill to your cousin. Write the next thing this person says: one to three natural spoken sentences that answer Lucía. Do not say goodbye or suggest leaving unless Lucía does so first. Apart from the sentence you are told to include, everything must be perfectly correct Spanish. Write only the words spoken.',
          user: `${said.join('\n')}\n\n${error ? `Include this sentence exactly as it stands, errors and all, and do not correct it or repeat it: "${error.wrong}"` : 'Use only correct Spanish.'}`,
          schema: line,
          care: 'quick',
        }),
      )) as { say: string };
      scripted.push(say);
      const audio = await services.call(id, 'textToSpeech', (tts) =>
        tts.speak({ text: say, voice: learner.ids[azure ? 'azure' : 'elevenlabs'] ?? '', locale: learner.locale, format: 'wav' }),
      );
      spoken += wavSeconds(audio);
      const began = Date.now();
      const reply = await conversations.say(id, conversation, audio, new Date());
      waits.push((Date.now() - began) / 1000);
      if ('problem' in reply) throw new Error(reply.problem);
      said.push(`You: ${say}`, `Lucía: ${reply.ok.text}`);
      console.log(`Turn ${turn + 1}`);
      if (conversations.latest(id, 'es', section.id)?.state !== 'open') break;
    }
    result = await conversations.end(id, conversation, new Date());
  } finally {
    // What was spent here was really spent, so it goes on the learner's own meter.
    for (const row of store.raw.prepare('SELECT spent_at, service, provider, units, unit, cost FROM spend_log').all()) {
      own.logSpending(profile.id, row as never);
    }
    rmSync(place, { recursive: true, force: true });
  }
  if (result.problem) throw new Error(result.problem);

  const errors = result.turns.flatMap((t) => t.errors).filter((e) => e.kind !== 'pronunciation');
  const hit = (p: Planted) => errors.find((e) => p.right.test(e.correction));
  const heard = (p: Planted) => result.turns.some((t) => t.speaker === 'learner' && t.text.toLowerCase().replace(/[^\p{L} ]/gu, '').includes(p.wrong.toLowerCase().replace(/[^\p{L} ]/gu, '')));
  const extra = errors.filter((e) => !PLANTED.some((p) => p.right.test(e.correction)));
  const partner = result.turns.filter((t) => t.speaker === 'partner').reduce((n, t) => n + t.text.length, 0);
  // Speech runs at about 900 characters a minute.
  const minutes = spoken / 60 + partner / 900;
  const scores = result.turns.flatMap((t) => (t.pronunciation === null ? [] : [t.pronunciation]));
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / Math.max(1, list.length);
  const uttered = PLANTED.filter((p) => scripted.some((s) => s.toLowerCase().includes(p.wrong.toLowerCase())));
  const rows = uttered.map((p) => {
    const found = hit(p);
    return `<tr${found ? '' : ' class="differs"'}><td>${html(p.wrong)}<div class="note">${html(p.note)}</div></td><td>${heard(p) ? 'Yes' : 'Not as spoken'}</td><td>${found ? `${html(found.correction)}<div class="note">${html(found.explanation)}</div>` : 'Missed'}</td></tr>`;
  });
  let n = 0;
  const body = `<h1>Conversation Check</h1>
<p>A stand-in for the learner held a spoken conversation with Lucía and made ${uttered.length} errors decided in advance. The feedback found ${uttered.filter(hit).length} of them, and marked ${extra.length} other ${extra.length === 1 ? 'thing' : 'things'}.</p>
<p>The conversation ran about ${minutes.toFixed(1)} minutes and cost $${result.cost.toFixed(2)}, which is $${(result.cost / minutes).toFixed(3)} a minute. Lucía took ${average(waits).toFixed(1)} seconds to answer on average, and ${Math.max(...waits).toFixed(1)} at most. Pronunciation averaged ${Math.round(average(scores))} of 100.</p>
<p>${result.turns.at(-1)?.speaker === 'partner' && result.turns.filter((t) => t.speaker === 'learner').length < TURNS ? `Lucía said goodbye after ${result.turns.filter((t) => t.speaker === 'learner').length} turns by the learner.` : 'Lucía did not bring the conversation to a close.'}</p>
<h2>Planted errors</h2><table><thead><tr><th>Said</th><th>Transcribed as said</th><th>Correction</th></tr></thead><tbody>${rows.join('')}</tbody></table>
<h2>Other errors marked</h2>${extra.length === 0 ? '<p>None.</p>' : `<table><thead><tr><th>Words</th><th>Correction</th></tr></thead><tbody>${extra.map((e) => `<tr><td>${html(e.wrong)}<div class="note">${html(e.kind)}</div></td><td>${html(e.correction)}<div class="note">${html(e.explanation)}</div></td></tr>`).join('')}</tbody></table>`}
<h2>Transcript</h2><table><tbody>${result.turns.map((t) => `<tr><td>${t.speaker === 'learner' ? 'Learner' : 'Lucía'}</td><td>${html(t.text)}${t.speaker === 'learner' && scripted[n++] !== t.text ? `<div class="note">Spoken: ${html(scripted[n - 1]!)}</div>` : ''}${t.errors.filter((e) => e.kind === 'pronunciation').map((e) => `<div class="note">Pronunciation: ${html(e.wrong)}. ${html(e.explanation)}</div>`).join('')}</td></tr>`).join('')}</tbody></table>
<h2>Added to the reviews</h2>${store.personalItems(id, 'es').map((i) => `<p>${html(i.prompt)}<br><span class="quiet">${html(i.answer)}</span></p>`).join('')}
<h2>Section items</h2><p>Used: ${html(result.used.join(', ') || 'none')}.</p><p>Not used: ${html(result.unused.join(', ') || 'none')}.</p>`;
  store.close();
  return save(folder, 'conversation.html', page('Conversation Check', body));
}
