import type { Section } from './types';

// Every answer a learner gives belongs to a place in a section: its part, page,
// block, and prompt. The place names it in the database and on screen.

export interface AnswerPlace {
  place: string;
  /** True for the section's closing test. */
  test: boolean;
  /** What the learner was told to do. */
  instruction: string;
  prompt: string;
  /** True when the answer is in the language being learned. */
  inTarget: boolean;
  /** A short composition, which counts for more. */
  long: boolean;
  /** Only the listed answers are right. */
  fixed: boolean;
  answers: string[];
  items: string[];
}

export const placeOf = (part: string, page: number, block: number, prompt: number): string => `${part}.${page}.${block}.${prompt}`;

/** Every place in a section that takes an answer, in order. */
export function answerPlaces(section: Section): AnswerPlace[] {
  const places: AnswerPlace[] = [];
  for (const part of section.parts) {
    part.pages.forEach((page, p) =>
      page.blocks.forEach((block, b) => {
        const test = part.kind === 'test';
        if (block.type === 'exercise') {
          block.prompts.forEach((prompt, i) =>
            places.push({
              place: placeOf(part.kind, p, b, i),
              test,
              instruction: block.instruction,
              prompt: prompt.prompt,
              inTarget: !prompt.target,
              long: block.long ?? false,
              fixed: block.fixed ?? false,
              answers: prompt.answers ?? [],
              items: prompt.items ?? [],
            }),
          );
        }
        if (block.type === 'listening') {
          block.dictation.forEach((sentence, i) =>
            places.push({
              place: placeOf(part.kind, p, b, i),
              test,
              instruction: 'Write down the sentence.',
              prompt: sentence,
              inTarget: true,
              long: false,
              fixed: true,
              answers: [sentence],
              items: [],
            }),
          );
        }
      }),
    );
  }
  return places;
}
