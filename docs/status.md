# Status

Where the build stands, what is unfinished, and the next step. Rewrite this at the end of every session. Decisions are in `docs/decisions.md`, and this document does not repeat them.

Last written on December 22, 2026.

## Where things stand

- **Phases 1 to 6 are done.** Phase 7, the release, waits for Apple to approve Reggie's developer account. He sent his identity documents on December 22.
- **Phase 8 has begun**, one unit at a time, with the `write-unit` skill.

| Course | Written and approved | Draft |
| --- | --- | --- |
| German | A1, all five units (16 lessons). A2, Unit 1 (5 lessons) | None |
| Spanish | A1, Unit 1 (3 lessons). A2, Unit 1: the lesson on object pronouns. B2, Units 1 and 2 (10 lessons) | A2, "The Preterite and the Imperfect", and B1, "The Present Subjunctive", both written for a class on December 17 |
| Polish | The placement test. The four partners' portraits. All art of A1, Unit 1, and A2, Unit 1 | See "The next step" |
| French | Three plates and the tile | Three lessons written for a class on December 17 |

- **Every reading** in German, Spanish, and French has a one-line credit with a link, and its full record in `provenance`.
- **Pictures in line** stand in most German and Spanish lessons. All artwork in the Polish pack is approved. The Mandarin tile is approved.
- **Commit after each unit.** Reggie has said to commit and push each time he was asked.

## The next step

Polish, through C1, without stopping for approval of each unit. Reggie asked for this on December 22. The plan of the whole course is `docs/outlines/sequence-polish.md`: 41 units. Every unit stays a draft until he has read it.

| Units | Where they stand |
| --- | --- |
| A1, Unit 1. A2, Unit 1 | Proofread, walked through, and their art approved. Still drafts |
| A1, Units 2 to 5 | Written, merged, proofread, given review tests, and walked through. Their art is on the review page, numbers 48 to 74, and not yet approved |
| A2, Units 2 and 3 | Being written by ten authors, in the scratch folders `a2u2` and `a2u3` |
| A2, Units 4 and 5 | Outlined. Not written |
| B1 | Being outlined by two agents, Units 1 to 4 and Units 5 to 8 |
| B2 and C1 | In the sequence only. Each unit needs an outline first |

How a unit is written now:

1. One agent outlines a few units at once, with `tools/briefs/` and the brief in the last session's scratch folder as a model. Each outline fixes a "Core" of grammar and words for every lesson, so that authors can work at once and two units can be written together.
2. One author for each lesson, with `tools/briefs/author.md` and `tools/briefs/language-polish.md`.
3. `tools/merge-sections.py`, then `tools/add-unit.py`, then `tools/place-pictures.py`, then `npm test`. The size test may ask for a lesson to be trimmed.
4. One proofreader for each lesson, with `tools/briefs/proofread-polish.md`, and one writer of the review test. Install the test with `tools/add-review.py`.
5. One walk-through of the unit on the cheaper model, with `tools/audit-brief.md`. Fix what it finds, and put anything general into the brief.
6. `tools/art-review-page.py`, from number 75.

The A2 outlines were changed on December 22 where A1 had used their subjects (the milk bar, the dwarfs of Wrocław, Lech, the goats of Poznań, Wieliczka, and Copernicus). The ration cards of the 1980s stay as a reading in A2, Unit 4, though a conversation in A1, Unit 4, is set in a store of 1981.

After Polish: build the Mac app for Reggie's mother. Telling her how to open an unsigned app is a last resort.

## Unfinished

- **Voices.** Reggie has heard them, and the Polish ones are fine. Piotr has no voice chosen, so he speaks with the service's first Polish male voice. The fix for Swiss German with an ElevenLabs key is tested without the network, and has not been heard with a real key.
- **The download link is dead.** No release has been published on GitHub, so the link on the website and in the README finds nothing.
- **Not verified in Polish A2, Unit 1.** The dates of four engravers and of two plates rest on the Commons records. The rule on how a Polish email opens and closes was written from knowledge, with no source opened. The legend of the trumpeter dates only from the 1920s, and is told as a legend.
- **Portraits placed by eye.** Reggie says the cutout of the mouth does not always sit on the seam of the lips. The mouths and eyes of all twelve partners (four each in Polish, German, and Spanish) were set from the picture and have not been checked against it. A script in the scratch folder that draws them over the portraits came out blank and was left. To do: draw each mouth line over its portrait, look, and correct `voices.json`.
- **About Jeronimo.** Reggie has not yet opened it from the menu. Claude could not click a system menu.
- **Recordings.** Units written since December 21 have no bundled recordings. Each is made on first use. `npm run recordings` needs keys.
- **Typing note.** It covers the Mac only. Windows has no long press.
- **Four facts told from memory** in the Spanish readings: Sodeto's 120 million euros, the fresco's 57,000 visitors in its first year, the Portuguese operator's denial, and why Sor Juana stopped writing.
- **Two Spanish B2 lessons and two German lessons have no picture in line:** "The Future Perfect", "Supposition", "Clauses of Time", and "Dative Pronouns and Verbs". The Spanish A2 and B1 lessons have none either.
- **The Lilienstein etching** now stands in the German lesson on the comparative. A reading about a walk has not been written.
- **Sequence.** `docs/outlines/sequence.md` lists German and Spanish only. Polish has outlines for A1, Unit 1, and A2, Unit 1.
- **The download before a removal.** Reggie did a few Polish exercises, downloaded his data, and saw Spanish in the file. The download is the whole profile by design, with every language. To check once Polish is written: that the Polish answers were in it too. If the line before a removal should offer one language alone, that is a new feature.
- **The picture-trimming tool.** Three authors report that `tools/trim-picture.py` announces a crop and leaves the file as it was, and that it takes a pale sky for blank paper. To look at.
- **Tuwim.** Two A1 lessons have lines of Julian Tuwim to learn by heart, "Okulary" in the lesson on the plural and "Lokomotywa" in the lesson on the locative. He died in 1953, so the poems are free in Poland and may still be protected in the United States. Reggie has not yet decided.
- **Four plates to look at.** Numbers 66 and 72 on the review page are small files, 64 is cut at the sides, and 67 was cropped by its author.
- **The update notice** is approved and belongs to phase 9. Nothing of it is built.
- **Not seen in the app.** The welcome, the Begin button, the line before a language is removed, and the quicker playback of words are tested, and Claude has not looked at them in the running app.
- **French has no A1.** Its first lesson will need the welcome when it is written.

## Where things are

- The website deploys by itself on every push, at https://jeronimo-gamma.vercel.app/.
- Reggie reviews artwork on one artifact page, "Jeronimo: New Art for Review". Build it with `tools/art-review-page.py`, and go on from number 48.
- The scratch folders of the sessions are temporary. Everything needed from them is now in `tools/`, with three Polish briefs in `tools/briefs/`.
