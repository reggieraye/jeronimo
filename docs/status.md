# Status

Where the build stands, what is unfinished, and the next step. Rewrite this at the end of every session. Decisions are in `docs/decisions.md`, and this document does not repeat them.

Last written on December 22, 2026.

## Where things stand

- **Phases 1 to 6 are done.** Phase 7, the release, waits for Apple to approve Reggie's developer account. He sent his identity documents on December 22.
- **Phase 8 has begun**, one unit at a time, with the `write-unit` skill.

| Course | Written and approved | Draft |
| --- | --- | --- |
| German | A1, all five units (16 sections). A2, Unit 1 (5 sections) | None |
| Spanish | A1, Unit 1 (3 sections). A2, Unit 1: the section on object pronouns. B2, Units 1 and 2 (10 sections) | A2, "The Preterite and the Imperfect", and B1, "The Present Subjunctive", both written for a class on December 17 |
| Polish | The placement test. The four partners' portraits | A1, Unit 1: three sections, merged and NOT yet proofread, walked through, or given a review test |
| French | Three plates and the tile | Three sections written for a class on December 17 |

- **Every reading** in German, Spanish, and French has a one-line credit with a link, and its full record in `provenance`.
- **Pictures in line** stand in most German and Spanish sections. All artwork in the packs is approved.
- **All work is committed and pushed.** No agent is running.

## The next step

Polish, which is a Christmas present for Reggie's mother. She speaks some Polish and uses a Mac.

1. Finish Polish A1, Unit 1: write its review test, proofread the three sections, run the learner walk-through, fix what it finds, and show the unit to Reggie. Steps 5 to 9 of the `write-unit` skill.
2. Write Polish A2, Unit 1, from `docs/outlines/polish-a2-unit-1.md`. It teaches the past tense, which marks the speaker's sex, so every exercise accepts both forms.
3. Build the Mac app for her. If Apple has not approved the account, write the steps for opening an unsigned app with a right-click.

## Unfinished

- **Polish voices are untested.** Three have Azure voices named in `packs/pl/voices.json`, and Piotr has none. Reggie must listen, since Claude cannot hear.
- **Portraits placed by eye.** The eyes and mouths of the German pair (Anna, Klara) and the four Polish partners were set from the picture. The blink and the mouth need a look in a conversation.
- **About Jeronimo.** Reggie has not yet opened it from the menu. Claude could not click a system menu.
- **Recordings.** Units written since December 21 have no bundled recordings. Each is made on first use. `npm run recordings` needs keys.
- **Typing note.** It covers the Mac only. Windows has no long press.
- **Four facts told from memory** in the Spanish readings: Sodeto's 120 million euros, the fresco's 57,000 visitors in its first year, the Portuguese operator's denial, and why Sor Juana stopped writing.
- **Two Spanish B2 sections and two German sections have no picture in line:** "The Future Perfect", "Supposition", "Clauses of Time", and "Dative Pronouns and Verbs". The Spanish A2 and B1 sections have none either.
- **The Lilienstein etching** now stands in the German section on the comparative. A reading about a walk has not been written.
- **Sequence.** `docs/outlines/sequence.md` lists German and Spanish only. Polish has outlines for A1, Unit 1, and A2, Unit 1.

## Where things are

- The website deploys by itself on every push, at https://jeronimo-gamma.vercel.app/.
- Reggie reviews artwork on one artifact page, "Jeronimo: New Art for Review". Build it with `tools/art-review-page.py`, and go on from number 38.
- The scratch folder of the session of December 21 and 22 is temporary. Everything needed from it is now in `tools/`.
