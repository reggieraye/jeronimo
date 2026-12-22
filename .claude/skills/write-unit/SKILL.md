---
name: write-unit
description: Writes a unit of a course (about five sections and a review test) with one author for each section in parallel, then merges, proofreads, walks it through as a learner, adds pictures, and brings it to Reggie as a draft. Use when asked to write a unit, a level's first unit, or the sections of a new language.
---

# Writing a unit

The rules a section must keep are in `docs/course.md`, "Writing a section", and the file format is in `packs/README.md`. This skill is the order of work and the tools. One unit at a time: write it, test it, and show it, before the next.

## Order of work

1. **Outline.** Write `docs/outlines/<language>-<level>-unit-<n>.md` on the model of the existing ones: where the unit stands, a table of sections with grammar and vocabulary themes, and for each section its reading, passage to learn by heart, listening, conversation, and first idea for the plate. No list of questions for Reggie.
2. **The pack.** A new language needs `voices.json` (with a `variant` listed in `pack.json`), `phrases.json`, `items.json` as `[]`, `glosses.json` as `{}`, and `speakerCues` in `pack.json`. Keep `status` as `planned` and `course` empty until sections are merged.
3. **Authors.** One agent for each section, all started in one message, each writing into a folder of its own outside the repository. Give each the brief in `tools/briefs/author-sounds-unit.md` or `author-grammar-unit.md`, adapted, and a task message that names its section, id, model, partner, folder, and what earlier sections teach. Fix the core vocabulary of each section in the brief, so that authors working at once do not collide. A section takes about 15 to 25 minutes and 200,000 tokens.
4. **Merge.** `python3 tools/merge-sections.py . <language> <folder>... --dry`, then without `--dry`. It drops a word that an earlier section teaches. Add the sections to `pack.json` with `"draft": true`. Widen any old gloss that misleads at the new level.
5. **Review test.** One agent writes `unit-<level>-<n>-review.json` on the model of an existing review test, drawing on every section.
6. **Proofread.** One agent for each section, with `tools/briefs/proofread-*.md`, editing only its own file. Check any fact a proofreader changes from memory against the source the author opened.
7. **Walk through.** Run the `audit-course` skill on the unit. Fix what it finds before Reggie sees the unit.
8. **Pictures.** Each author proposes one picture in line. For sections without one, run a search with `tools/briefs/pictures-in-line.md`. Trim each file with `tools/trim-picture.py`, and place them with `tools/place-pictures.py`.
9. **Show it.** Run `npm test`. Build the art page with `tools/art-review-page.py` and publish it as an artifact. Report in a short table: sections, readings, plates, what the walk-through found, where the unit departs from its outline, and what is not verified. Commit when Reggie says so.
10. **Approve.** When he approves, clear the `draft` marks and set the art records to approved, and add a line to `docs/decisions.md`.

## Things that went wrong before

- Wikimedia refuses requests when several agents ask at once, and its search often fails. Tell agents to fetch pages by title, to go through categories, and to wait between requests.
- Authors put every instruction into the language. Only what `docs/course.md` lists for the level changes.
- A script that adds answers must be run once, and its output checked for garbled strings.
- A proofreader without the network "corrects" facts from memory. The author's opened source wins.
- Do not start agents shortly before Reggie opens a new thread. A new session does not hear them finish.
- Polish marks the sex of the speaker in the past tense. The Polish briefs, `author-polish-grammar-unit.md` and `proofread-polish-*.md`, say how answers, recordings, and partners deal with it.
- Other briefs kept for reuse: `placement-test.md`, `partner-portraits.md`, `rewrite-section-for-level.md`, and `credits-and-storytelling.md`.
