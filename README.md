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

Phase 2 of 7: the engine. Learner data model, spaced review with FSRS, the review session, review-only sessions for the school year, export, restore, and backup.

`npm run simulate` prints sixty simulated days of reviews, with the interval set at each one.
