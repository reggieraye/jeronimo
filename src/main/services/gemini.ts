import { request, type Fetch } from './http';
import { geminiFlash, tokens } from './prices';
import { ServiceError, type Answer, type LanguageModel, type ModelRequest } from './types';

const HOST = 'https://generativelanguage.googleapis.com/v1beta/models';

interface Reply {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; thoughtsTokenCount?: number };
}

export class Gemini implements LanguageModel {
  readonly model = 'gemini-3.8-flash';

  constructor(
    private key: string,
    private fetcher: Fetch,
    private now: () => Date,
  ) {}

  private headers() {
    return { 'content-type': 'application/json', 'x-goog-api-key': this.key };
  }

  async check(): Promise<void> {
    try {
      await request(this.fetcher, 'Gemini', HOST, { headers: this.headers() });
    } catch (error) {
      // Google answers a malformed key with 400, not 401.
      if (error instanceof ServiceError && error.kind === 'failed' && error.message.includes('400')) {
        throw new ServiceError('badKey', 'Gemini did not accept the key. Check it in Settings.');
      }
      throw error;
    }
  }

  async ask({ system, user, schema, history }: ModelRequest): Promise<Answer<unknown>> {
    const response = await request(this.fetcher, 'Gemini', `${HOST}/${this.model}:generateContent`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [...(history ?? []).map((h) => ({ role: h.from, parts: [{ text: h.text }] })), { role: 'user', parts: [{ text: user }] }],
        generationConfig: { responseFormat: { text: { mimeType: 'APPLICATION_JSON', schema } } },
      }),
    });
    const reply = (await response.json()) as Reply;
    const usage = reply.usageMetadata ?? {};
    const output = (usage.candidatesTokenCount ?? 0) + (usage.thoughtsTokenCount ?? 0);
    const use = tokens(geminiFlash(this.now()), usage.promptTokenCount ?? 0, output);
    const candidate = reply.candidates?.[0];
    if (candidate?.finishReason !== 'STOP') {
      console.error(`Gemini stopped early: ${candidate?.finishReason ?? 'no answer'}`);
      throw new ServiceError('failed', 'Gemini did not give a complete answer.', use);
    }
    const text = (candidate.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('');
    try {
      return { value: JSON.parse(text), use };
    } catch {
      throw new ServiceError('failed', 'Gemini gave an answer that could not be read.', use);
    }
  }
}
