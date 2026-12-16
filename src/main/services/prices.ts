import type { Use } from './types';

// List prices in US dollars, read from each provider on December 15, 2026.
// The meter counts every call at these prices. It does not know about free
// allowances or private discounts, so it can only overstate the bill.

/**
 * lingolix.com/en/pricing. The Starter plan is 5 euros a month for 180 minutes,
 * counted here by the minute at about 1.20 dollars to the euro. The first 15
 * minutes of a month are free without a plan.
 */
export const LINGOLIX = { perHour: 2 };

interface TokenPrice {
  /** Per million tokens. Thinking is billed as output. */
  input: number;
  output: number;
  /** Input read from the provider's cache, and input written to it. */
  cacheRead?: number;
  cacheWrite?: number;
}

/** platform.claude.com */
export const CLAUDE_OPUS: TokenPrice = { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 };

/** ai.google.dev/gemini-api/docs/pricing. Google doubles the price on January 1, 2027. */
export function geminiFlash(now: Date): TokenPrice {
  return now < new Date('2027-01-01T00:00:00Z') ? { input: 0.75, output: 3.75 } : { input: 1.5, output: 7.5 };
}

/** elevenlabs.io/pricing/api: Flash, per 1,000 characters, and Scribe v3, per hour. */
export const ELEVENLABS = { per1000Characters: 0.04, perHour: 0.2 };

/** prices.azure.com, East US: neural voices, speech to text, and the enhanced feature that adds pronunciation scores. */
export const AZURE = { per1000Characters: 0.015, perHour: 1, pronunciationPerHour: 1.3 };

export function tokens(price: TokenPrice, input: number, output: number, cache: { read: number; written: number } = { read: 0, written: 0 }): Use[] {
  const cached = [
    { units: cache.read, unit: 'cached input tokens', cost: (cache.read * (price.cacheRead ?? price.input)) / 1_000_000 },
    { units: cache.written, unit: 'input tokens written to cache', cost: (cache.written * (price.cacheWrite ?? price.input)) / 1_000_000 },
  ].filter((entry) => entry.units > 0);
  return [
    ...cached,
    { units: input, unit: 'input tokens', cost: (input * price.input) / 1_000_000 },
    { units: output, unit: 'output tokens', cost: (output * price.output) / 1_000_000 },
  ];
}

export function characters(per1000: number, text: string): Use[] {
  return [{ units: text.length, unit: 'characters', cost: (text.length * per1000) / 1000 }];
}

export function seconds(perHour: number, length: number): Use[] {
  return [{ units: length, unit: 'seconds', cost: (length * perHour) / 3600 }];
}
