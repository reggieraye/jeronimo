# Writing a course for Jeronimo

This is for a person who writes course material with an AI assistant, and for the assistant. Reggie Raye directs the project and decides what is merged.

## What a contribution is

One or more whole units of one language, on a branch of their own. A unit is about five lessons and a review test. Write one unit, check it, and push it before the next.

A contribution changes only these:

- `packs/<language code>/`, the course itself.
- `docs/outlines/`, the outline of each unit you write.
- `docs/unverified-<language>.md`, one paragraph for each unit on what you could not check.

Leave everything else alone: the app's code, the tools, the briefs, the skills, `CLAUDE.md`, and the documents in `docs/`. If one of them seems wrong, say so in your message to Reggie.

## What to read

| Read | For |
| --- | --- |
| `docs/course.md` | How a course is built, how a lesson is written, and the editorial rules |
| `packs/README.md` | The format of a pack |
| `.claude/skills/write-unit/SKILL.md` | The order of work for one unit |
| `tools/briefs/author.md`, and `tools/briefs/language-<name>.md` | What the author of one lesson is told |
| `docs/outlines/sequence.md` | The units of Spanish and German, in order |
| `docs/design.md`, "Writing rules that go with it" | How the prose reads |

## What your computer needs

A Mac or a Windows PC, with three free programs: Git, Node 22.12 or later, and Python 3. Run `npm install` once in the project's folder. It brings everything else, including the program the tools use for pictures.

The documents write commands as `python3 tools/...`. On Windows the command is `python tools/...`. The tools read and write every file as UTF-8, whatever the computer's own setting.

`npm run dev` opens the app from the source, which is how you read the lessons you write. Packaging the app for download is done on Reggie's Mac, and a contributor does not need it.

As of December 28, 2026, nobody has yet written a unit on Windows. If a tool fails there, send Reggie the message it prints.

## The order of work

The `write-unit` skill is the process. With Claude Code it runs as written: say "write the next unit of Spanish with the write-unit skill". With another assistant, follow the same steps by hand. Each step that the skill gives to an agent is a separate job with the brief it names: write the outline, write each lesson from `tools/briefs/author.md`, merge with `tools/merge-unit.py`, write the review test, proofread each lesson with the proofreading brief, and walk through the unit as a learner with `tools/audit-brief.md`. Do not skip the proofreading or the walk-through. They found a real fault in every unit of the Polish course.

## Rules for a contributor

- **Lessons stay drafts.** Each new lesson carries `"draft": true` in `pack.json`. Reggie takes the mark off.
- **Art stays unapproved.** Each new art record carries `"approved": false`. Reggie approves every work himself. Plates are romantic academic oils by a maker of the country, in the public domain.
- **Facts are real and checked.** A reading names its source. What you could not check goes into `docs/unverified-<language>.md`.
- **Nothing in copyright is copied in.** It is discussed and linked.
- **No key is ever committed.** Service keys stay in the app's settings on your own computer.
- **The tests pass.** Run `npm test` before you push.
- **The decisions are Reggie's.** Where `CLAUDE.md` says to ask Reggie, to record his decision, or to rewrite `docs/status.md`, a contributor's assistant does none of these. It asks the contributor, and the open point goes into the message to Reggie.

## Sending it

Push your branch to GitHub and tell Reggie its name. Say what you wrote, what the walk-through found, and what you could not check. He and Claude then vet it with the `vet-contribution` skill: the tests, a check of what changed, a proofreader on every lesson, a learner's walk-through, a reading against the editorial rules, and his own review of the art. Small faults are fixed on your branch. Larger ones come back to you as a list.

## License

By contributing you agree that the text and data of a pack are licensed under Creative Commons Attribution-ShareAlike 4.0, as `packs/LICENSE` says, and that the code keeps the PolyForm Noncommercial license of the project.
