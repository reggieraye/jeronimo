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
| Polish | The placement test. The four partners' portraits | A1, Unit 1 (3 sections and the review test) and A2, Unit 1 (5 sections and the review test). Both are proofread and walked through, and wait for Reggie to read them and approve them |
| French | Three plates and the tile | Three sections written for a class on December 17 |

- **Every reading** in German, Spanish, and French has a one-line credit with a link, and its full record in `provenance`.
- **Pictures in line** stand in most German and Spanish sections. All artwork in the Polish pack is approved. The Mandarin tile is approved.
- **The last round of December 22 is not committed**: the welcome, the captions, Begin, the removal line, the Swiss voices, the quicker playback, and the Mandarin tile. Reggie has been asked.

## The next step

Polish, which is a Christmas present for Reggie's mother. She speaks some Polish and uses a Mac.

1. Reggie reads Polish A1, Unit 1, and A2, Unit 1, in the app, and approves or returns them. Their artwork is approved, and the sections are still marked `draft`. On approval, clear the marks.
2. Build the Mac app for her. Telling her how to open an unsigned app is a last resort, and the step is now "Open Anyway" in System Settings, under Privacy & Security. A right-click no longer works.
3. Polish A1, Units 2 to 5, are not written. The A2 unit assumes an ordinary A1 course. A learner who finishes A1, Unit 1, has nothing to go on to until they are written, or until she moves her place to A2.

## Unfinished

- **Voices.** Reggie has heard them, and the Polish ones are fine. Piotr has no voice chosen, so he speaks with the service's first Polish male voice. The fix for Swiss German with an ElevenLabs key is tested without the network, and has not been heard with a real key.
- **The download link is dead.** No release has been published on GitHub, so the link on the website and in the README finds nothing.
- **Not verified in Polish A2, Unit 1.** The dates of four engravers and of two plates rest on the Commons records. The rule on how a Polish email opens and closes was written from knowledge, with no source opened. The legend of the trumpeter dates only from the 1920s, and is told as a legend.
- **Portraits placed by eye.** The eyes and mouths of the German pair (Anna, Klara) and the four Polish partners were set from the picture. The blink and the mouth need a look in a conversation.
- **About Jeronimo.** Reggie has not yet opened it from the menu. Claude could not click a system menu.
- **Recordings.** Units written since December 21 have no bundled recordings. Each is made on first use. `npm run recordings` needs keys.
- **Typing note.** It covers the Mac only. Windows has no long press.
- **Four facts told from memory** in the Spanish readings: Sodeto's 120 million euros, the fresco's 57,000 visitors in its first year, the Portuguese operator's denial, and why Sor Juana stopped writing.
- **Two Spanish B2 sections and two German sections have no picture in line:** "The Future Perfect", "Supposition", "Clauses of Time", and "Dative Pronouns and Verbs". The Spanish A2 and B1 sections have none either.
- **The Lilienstein etching** now stands in the German section on the comparative. A reading about a walk has not been written.
- **Sequence.** `docs/outlines/sequence.md` lists German and Spanish only. Polish has outlines for A1, Unit 1, and A2, Unit 1.
- **The update notice** is approved and belongs to phase 9. Nothing of it is built.
- **Not seen in the app.** The welcome, the Begin button, the line before a language is removed, and the quicker playback of words are tested, and Claude has not looked at them in the running app.
- **French has no A1.** Its first lesson will need the welcome when it is written.

## Where things are

- The website deploys by itself on every push, at https://jeronimo-gamma.vercel.app/.
- Reggie reviews artwork on one artifact page, "Jeronimo: New Art for Review". Build it with `tools/art-review-page.py`, and go on from number 48.
- The scratch folders of the sessions are temporary. Everything needed from them is now in `tools/`, with three Polish briefs in `tools/briefs/`.
