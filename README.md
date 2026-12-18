# Jeronimo

A local desktop app for learning languages to conversational fluency, named after St Jerome.

Originated by Reggie Raye. Source available for noncommercial use under the PolyForm Noncommercial License 1.0.0 (see `LICENSE` and `NOTICE`). Language packs under `packs/` carry their own share-alike license.

See `docs/brief.md` for what is being built, `docs/design.md` for the look, `docs/course.md` for the courses, `docs/decisions.md` for what has been decided, and `CLAUDE.md` for the standing rules.

## Running it

Node 22.12 or later is required.

```
npm install
npm run dev
```

`npm test` runs the automated tests, which need no network and no service keys.

## Where things are

| Folder | Holds |
| --- | --- |
| `packs/` | One folder per language: plain files the app reads as they are |
| `src/main/` | The desktop shell: pack loading, the local database, key storage |
| `src/renderer/` | The interface |
| `src/shared/` | Types and checks used by both |
| `tests/` | Automated tests |
| `docs/` | The brief, the design, the courses, the decisions, the archived specification, and the early mockups |
| `site/` | The page the app is downloaded from |

Your profile and progress are stored in your user data folder, outside this repository. Service keys are encrypted there by the operating system and are never exported, backed up, or committed.

## Status

Phase 6 of 9: a start at every level. The first section of Spanish B2 is written, as the model for the rest, and the course text passes gradually into the language being learned.

The phase before it was placement. A learner opening Spanish or German for the first time takes a test of about 20 minutes in reading, listening, writing, and speaking, or begins at A1, or chooses a section. Each learner has one place in a course. The checks, the Continue button, and the bar on the tile all follow from it, and "Move my place here" in any written section moves it. The rules of the test are in `src/shared/placement.ts`, and the tests themselves are in the language packs.

Behind it are the services. Language model, text to speech, speech to text, and pronunciation scoring, each behind an interface in `src/main/services/`; the spend meter; recordings made once and kept; and the grading of exercises, dictation, and tests.

Three checks use your own keys, should cost about a dollar together, and open a report when they finish. They are run by hand and are not part of `npm test`.

- `npm run check:grading` compares the language model's grades with fifty answers graded by hand in each language.
- `npm run check:conversation` holds a spoken conversation in Spanish with a stand-in for the learner, who makes ten errors decided in advance, and reports how many were found and what it cost.
- `npm run check:voices` reads one sentence in every voice, for judging by ear.

`npm run simulate` prints sixty simulated days of reviews, with the interval set at each one.
