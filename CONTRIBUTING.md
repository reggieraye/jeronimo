# Writing a course for Jeronimo

This is for a person who writes course material with an AI assistant, and for the assistant. Reggie Raye directs the project and decides what is merged.

## What a contribution is

Whole units of one language, on one branch for that language, such as `spanish`. A unit is about five lessons and a review test. Write one unit, check it, and push it before the next. You may write a whole course this way without waiting for anyone.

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

## Starting with Claude Code

You do not need to be a programmer. Claude does the setup and the writing, and you steer it and read what it makes. Open the project's folder in VS Code, open Claude Code there, and choose the model Fable.

**The first time,** paste this:

> I am a contributor, not Reggie, and I am not a developer. My computer runs [Windows or macOS]. Check that Git, Node 22.12 or later, and Python 3 are installed. If one is missing, tell me exactly what to download and click, one step at a time. Then run npm install and npm test, and start the app with npm run dev. Tell me in plain words what happened. If something fails, do not change the project to work around it. Show me the message so that I can send it to Reggie.

**For each unit,** start a new conversation and paste this, with the language, the level, and the unit changed:

> I am a contributor, not Reggie. Read CLAUDE.md, CONTRIBUTING.md, and docs/status.md. Work on the branch named spanish, and make it from main if it does not exist yet. Write Spanish A1, Unit 2, as docs/outlines/sequence.md names it, with the write-unit skill. Choose the artwork yourself by the standards in docs/course.md, "Artwork". Do not stop for my approval between steps. Run no more than six agents at a time. When the unit is merged on the branch, proofread, and walked through, run npm test, commit, push the branch, and give me a short report.

A unit takes a few hours. If Claude stops because of a usage limit, wait for the limit to reset and type "Please continue." The first time it pushes, a browser window asks you to sign in to GitHub. To send work back, Reggie must first have added your GitHub account to the project.

When Claude reports, run `npm run dev`, open the language, choose "Choose where to begin", and read the new lessons as a learner would. Play the recordings. Tell Claude in plain words about anything that seems wrong.

Three rules keep you safe. If Claude wants to change the app itself, install something new, or change a setting, say no and ask Reggie. Never paste a password or a key into the chat. Nothing you do on your branch can break anyone else's copy.

## The order of work

The `write-unit` skill is the process. With Claude Code it runs as written: say "write the next unit of Spanish with the write-unit skill". With another assistant, follow the same steps by hand. Each step that the skill gives to an agent is a separate job with the brief it names: write the outline, write each lesson from `tools/briefs/author.md`, merge with `tools/merge-unit.py`, write the review test, proofread each lesson with the proofreading brief, and walk through the unit as a learner with `tools/audit-brief.md`. Do not skip the proofreading or the walk-through. They found a real fault in every unit of the Polish course.

## Rules for a contributor

- **Lessons stay drafts.** Each new lesson carries `"draft": true` in `pack.json`. Reggie takes the mark off.
- **You choose the art, and it stays unapproved.** Choose each work by the standards in `docs/course.md`, "Artwork", and do not wait for Reggie. Each new art record carries `"approved": false`. He approves the art when he certifies the course, and replaces what he turns down.
- **Facts are real and checked.** A reading names its source. What you could not check goes into `docs/unverified-<language>.md`.
- **Nothing in copyright is copied in.** It is discussed and linked.
- **No key is ever committed.** Service keys stay in the app's settings on your own computer.
- **The tests pass.** Run `npm test` before you push.
- **The decisions are Reggie's.** Where `CLAUDE.md` says to ask Reggie, to record his decision, or to rewrite `docs/status.md`, a contributor's assistant does none of these. It asks the contributor, and the open point goes into the message to Reggie.

## Sending it, and what happens to it

Push your branch after every unit. Nothing more is needed while you work.

When a level is complete, or the whole course, open a pull request from your branch. That is how Reggie hears of it: GitHub sends him word. Claude can give you the link that opens one, which for the branch `spanish` is `https://github.com/reggieraye/jeronimo/compare/main...spanish?expand=1`. In its text, say what you wrote, what the walk-throughs found, and what you could not check.

Your work is then merged as a draft, once the automated checks pass: the tests, and a check that the change stays inside the course, that the lessons are marked as drafts, and that no key was committed. A draft is in the app from the next version that is published, with the word Draft beside each lesson, and everyone may use it.

Later, Reggie reviews the course and certifies it: the language, the lessons against the rules of `docs/course.md`, and the artwork. Faults found then are fixed by you or by Claude, and the draft marks come off. `docs/course.md`, "Draft and certified courses", has the whole policy.

## License

By contributing you agree that the text and data of a pack are licensed under Creative Commons Attribution-ShareAlike 4.0, as `packs/LICENSE` says, and that the code keeps the PolyForm Noncommercial license of the project.
