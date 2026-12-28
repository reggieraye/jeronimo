---
name: write-unit
description: Writes a unit of a course (about five lessons and a review test) with one author for each lesson in parallel, then merges, proofreads, walks it through as a learner, adds pictures, and brings it to Reggie as a draft. Use when asked to write a unit, a level's first unit, or the lessons of a new language.
---

# Writing a unit

The rules a lesson must keep are in `docs/course.md`, "Writing a lesson", and the file format is in `packs/README.md`. This skill is the order of work and the tools. One unit at a time: write it, test it, and show it, before the next.

## The model and the effort of each agent

Pass both explicitly every time an agent is started, with the `model` and `effort` of the Agent tool. An agent started without them takes the model of the session, which costs more than the work needs.

| Agent | Model | Effort |
| --- | --- | --- |
| Outline of a unit | `fable` | the session's own |
| Author of a lesson | `opus` | `high` |
| Proofreader of a lesson | `fable` | the session's own |
| Writer of a review test | `opus` | `high` |
| Learner walk-through | `sonnet` | `medium` |
| Search for pictures in line | `sonnet` | `medium` |

`opus` is the best Opus the session offers. The proofreader stays on `fable` because it is the last check on the language itself, and it is the cheapest agent of a unit. An agent that a usage limit stopped is resumed with a message, and keeps the model it began with.

## Order of work

1. **Outline.** Write `docs/outlines/<language>-<level>-unit-<n>.md` on the model of the existing ones: where the unit stands, a table of lessons with grammar and vocabulary themes, and for each lesson its reading, passage to learn by heart, listening, conversation, and first idea for the plate. No list of questions for Reggie.
2. **The pack.** A new language needs `voices.json` (with a `variant` listed in `pack.json`), `phrases.json`, `items.json` as `[]`, `glosses.json` as `{}`, and `speakerCues` in `pack.json`. Keep `status` as `planned` and `course` empty until lessons are merged.
3. **Authors.** One agent for each lesson, all started in one message, each writing into a folder of its own outside the repository. Give each `tools/briefs/author.md`, which is the same for every language, with the supplement of its language, `language-<name>.md`, and a task message that names the level, the unit and its outline, the lesson, its id, and the folder. Write a supplement before the first unit of a new language. Fix the core vocabulary of each lesson in the outline, under "Core", so that authors working at once do not collide. A unit on sounds uses `author-sounds-unit.md`. A lesson takes about 15 to 25 minutes and 200,000 tokens.
4. **Merge.** `python3 tools/merge-unit.py <language> <level> <unit number> "<Unit Title>" <folder>` does the whole step where the lessons stand in `<folder>/s1`, `<folder>/s2`, and so on, with the pictures in line in `<folder>/pictures`. By hand it is `python3 tools/merge-sections.py . <language> <folder>... --dry`, then without `--dry`. It drops a word that an earlier lesson teaches. Add the lessons to `pack.json` with `"draft": true`. Widen any old gloss that misleads at the new level. Then run `npx vitest run tests/shape.test.ts`. It holds every lesson within 20% of the norm for its size, and a lesson that misses is trimmed or sent back to its author.
5. **Review test.** One agent writes `unit-<level>-<n>-review.json` on the model of an existing review test, drawing on every lesson.
6. **Proofread.** One agent for each lesson, with `tools/briefs/proofread-*.md`, editing only its own file. Check any fact a proofreader changes from memory against the source the author opened.
7. **Walk through.** Run the `audit-course` skill on the unit. Fix what it finds before Reggie sees the unit.
8. **Pictures.** Each author proposes one picture in line. For lessons without one, run a search with `tools/briefs/pictures-in-line.md`. Trim each file with `tools/trim-picture.py`, and place them with `tools/place-pictures.py`.
9. **Show it.** Run `npm test`. Build the art page with `tools/art-review-page.py` and publish it as an artifact. Report in a short table: lessons, readings, plates, what the walk-through found, where the unit departs from its outline, and what is not verified. Commit when Reggie says so.
10. **Approve.** When he approves, clear the `draft` marks and set the art records to approved, and add a line to `docs/decisions.md`.

## Things that went wrong before

- No more than about six agents run at once. One unit's authors run first, then its proofreaders with the writer of its review test, then its walk-throughs. A wave of thirteen used up a five-hour usage limit twice.
- A picture in line finds no place when its `match` is not the lesson's own heading. `tools/place-pictures.py` now takes the heading in either language, and ends with an error when a picture is left out. Read its last lines.
- A conversation task longer than about 14 turns by the learner cannot be finished, because the app winds a conversation down. The author's brief says so. Check the speaking task of each lesson before it is proofread.
- What the editor could not verify in a unit, what was cut from a passage, and what the walk-through found go into `docs/unverified-<language>.md`, one paragraph for each unit. `docs/status.md` keeps one line that points there.
- Hard subjects are not avoided, and passages are not cut on a hair trigger. "Hard subjects, hostility, and jokes about real people" in `docs/course.md` says where discretion is wanted.
- Wikimedia refuses requests when several agents ask at once, and its search often fails. Tell agents to fetch pages by title, to go through categories, and to wait between requests.
- Authors put every instruction into the language. Only what `docs/course.md` lists for the level changes.
- A script that adds answers must be run once, and its output checked for garbled strings.
- A proofreader without the network "corrects" facts from memory. The author's opened source wins.
- Do not start agents shortly before Reggie opens a new thread. A new session does not hear them finish.
- Polish marks the sex of the speaker in the past tense. `language-polish.md` says how answers, recordings, and partners deal with it.
- Other briefs kept for reuse: `placement-test.md`, `partner-portraits.md`, `rewrite-section-for-level.md`, and `credits-and-storytelling.md`.
