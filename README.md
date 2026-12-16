# Jeronimo

A local desktop app for learning languages to conversational fluency, named after St Jerome.

Originated by Reggie Raye. Source available for noncommercial use under the PolyForm Noncommercial License 1.0.0 (see `LICENSE` and `NOTICE`). Language packs under `packs/` carry their own share-alike license.

See `docs/brief.md` for what is being built, `docs/spec.md` for the detail, and `CLAUDE.md` for the standing rules.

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
| `docs/` | The brief, the spec, the type system, and the early mockups |

Your profile and progress are stored in your user data folder, outside this repository. Service keys are encrypted there by the operating system and are never exported, backed up, or committed.

## Status

Phase 4 of 7: conversation. The learner holds a button to speak, an illustrated partner answers aloud, and the whole conversation is corrected once it is over. Every error becomes a review and is marked at the grammar rule it breaks.

Behind it are the services. Language model, text to speech, speech to text, and pronunciation scoring, each behind an interface in `src/main/services/`; the spend meter; recordings made once and kept; and the grading of exercises, dictation, and tests.

Three checks use your own keys, should cost about a dollar together, and open a report when they finish. They are run by hand and are not part of `npm test`.

- `npm run check:grading` compares the language model's grades with fifty answers graded by hand in each language.
- `npm run check:conversation` holds a spoken conversation in Spanish with a stand-in for the learner, who makes ten errors decided in advance, and reports how many were found and what it cost.
- `npm run check:voices` reads one sentence in every voice, for judging by ear.

`npm run simulate` prints sixty simulated days of reviews, with the interval set at each one.
