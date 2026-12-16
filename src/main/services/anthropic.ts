import { request, type Fetch } from './http';
import { CLAUDE_OPUS, tokens } from './prices';
import { ServiceError, type Answer, type LanguageModel, type ModelRequest } from './types';

const HOST = 'https://api.anthropic.com/v1';

interface Reply {
  content: { type: string; text?: string }[];
  stop_reason: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_creation_input_tokens?: number | null;
    cache_read_input_tokens?: number | null;
  };
}

/** Claude, over the plain web interface, since the project takes no dependency for it. */
export class Claude implements LanguageModel {
  readonly model = 'claude-opus-5-5';

  constructor(
    private key: string,
    private fetcher: Fetch,
  ) {}

  private headers() {
    return { 'content-type': 'application/json', 'x-api-key': this.key, 'anthropic-version': '2026-10-21' };
  }

  async check(): Promise<void> {
    await request(this.fetcher, 'Claude', `${HOST}/models`, { headers: this.headers() });
  }

  async ask({ system, user, schema, history, care }: ModelRequest): Promise<Answer<unknown>> {
    const response = await request(this.fetcher, 'Claude', `${HOST}/messages`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({
        model: this.model,
        max_tokens: 16_000,
        system,
        messages: [...(history ?? []).map((h) => ({ role: h.from === 'user' ? 'user' : 'assistant', content: h.text })), { role: 'user', content: user }],
        // A conversation is sent whole at each turn, and what was sent before is read back from the cache at a fraction of the price.
        ...(history ? { cache_control: { type: 'ephemeral' } } : {}),
        output_config: { effort: care === 'quick' ? 'low' : 'medium', format: { type: 'json_schema', schema } },
      }),
    });
    const reply = (await response.json()) as Reply;
    const { usage } = reply;
    const use = tokens(CLAUDE_OPUS, usage.input_tokens, usage.output_tokens, {
      read: usage.cache_read_input_tokens ?? 0,
      written: usage.cache_creation_input_tokens ?? 0,
    });
    if (reply.stop_reason !== 'end_turn') {
      console.error(`Claude stopped early: ${reply.stop_reason}`);
      throw new ServiceError('failed', 'Claude did not give a complete answer.', use);
    }
    const text = reply.content.filter((block) => block.type === 'text').map((block) => block.text ?? '').join('');
    try {
      return { value: JSON.parse(text), use };
    } catch {
      throw new ServiceError('failed', 'Claude gave an answer that could not be read.', use);
    }
  }
}
