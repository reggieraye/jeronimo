# Jeronimo: standing instructions

Jeronimo is a desktop language-learning app. Reggie Raye directs, and Claude builds.

## Read first

| Before | Read |
| --- | --- |
| Any work | `docs/brief.md`: what is being built. `docs/status.md`: where the build stands, what is unfinished, and the next step |
| Anything a learner sees, and any prose | `docs/design.md`: the look, the type, the spacing, and the writing rules |
| Any content in `packs/` | `docs/course.md` and `packs/README.md` |
| Writing a unit | The `write-unit` skill, and "Writing a lesson" in `docs/course.md` |
| Reopening a question | `docs/decisions.md`: what was decided, and when |

`docs/archive/` holds the original specification. It is history, and the documents above win.

A session run by someone other than Reggie follows `CONTRIBUTING.md` as well. A contributor writes course material and changes nothing else, and Reggie's decisions are not theirs to record.

## Working with Reggie

- After any build or change, report in one or two sentences: what he needs to do next, plus any caution. Never a wall of text.
- Answer directly and take a position. Push back when an instruction conflicts with the brief or with evidence.
- Each phase ends with something he can open and judge. Do not start the next phase until he approves.
- Ask before adding any dependency, service, or screen the brief does not name.
- When he decides something, add a line to `docs/decisions.md`, and change the document it belongs in.
- Keep no list of open questions in the documents. Raise a pending decision with him in conversation, when it matters.
- At the end of a session, rewrite `docs/status.md`.

## Rules that are broken most easily

- American spelling and the Oxford comma, everywhere: the app, the packs, the documents, the comments, and reports.
- Write like a well-loved language textbook. Name a thing literally, use the ordinary word, and prefer two plain sentences to one joined by a colon, a semicolon, or a dash. No flourishes, no "X, not Y" contrasts, no aphorisms, and no clever titles.
- Every piece of text takes one role from `docs/design.md`, and every distance is one of its named spaces. Do not add a size, a weight, or a distance. Raise it with Reggie.
- Outside the lessons the app says as little as possible. It gives no advice or encouragement, and it shows a score only on the Scores page.
- Artwork is human-made and in the public domain, and Reggie approves it.
- Facts in a course are real and checked. No invented words are presented as a quotation.

## Engineering rules

- TypeScript throughout; React inside Electron; SQLite for learner data; the open-source FSRS library for scheduling.
- A language is a folder of plain files (a language pack). Adding a language never changes code.
- Every outside service (language model, text-to-speech, speech-to-text, pronunciation scoring) sits behind an interface. A learner uses their own keys, or Reggie's through the relay described in `docs/brief.md`. Keys are stored locally and are never committed, exported, or backed up. The relay's keys exist only on the relay.
- Automated tests run with no network and no keys.
- Only public-domain or openly licensed material is committed. Artwork whose rights cannot be settled may be used, and is kept in a pack's `art/held/` folder, which is never committed. Anything plainly in copyright is linked, never copied in, except the brief quotations that `docs/course.md` allows in the Polish course.
- License: PolyForm Noncommercial 1.0.0 for code, with the required notice naming Reggie Raye as originator. Fetch the official license text from polyformproject.org; do not write it from memory. Language packs carry a share-alike Creative Commons license because the Wiktionary data requires it.
