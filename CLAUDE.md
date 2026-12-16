# Jeronimo: standing instructions

Jeronimo is a local desktop language-learning app. Reggie Raye directs; Claude builds. Read `docs/brief.md` before any work, and `docs/spec.md` (the full spec, exported from the Claude doc) for detail. Where the two disagree, the brief is newer and wins.

## Working with Reggie

- After any build or change, report in one or two sentences: what he needs to do next, plus any caution. Never a wall of text.
- Answer directly and take a position. Push back when an instruction conflicts with the brief or with evidence.
- American spelling everywhere, including code, comments, and generated files.
- Always use the Oxford comma, in everything in Jeronimo: the app's own text, language packs, documents, comments, and reports.
- Each phase ends with something he can open and judge. Do not start the next phase until he approves.
- Ask before adding any dependency, service, or screen the brief does not name.

## Design rules that are settled

- Less is more: close to one element per screen, easy wayfinding, never a black background.
- The files in `docs/mockups/` gesture toward the interface and its information structure. They are a direction, not a specification. Do not copy their markup or pixel values as final.
- Pages outside a language use ochre, from wheat to goldenrod. Inside a language one ink predominates; a complementary color appears only where contrast is needed. The inks are Spanish orange-leaning red, German Prussian blue, Russian russet brown, French purple, Italian olive, Polish crimson, Ukrainian sky blue, Mandarin emerald green, and Arabic goldenrod. An ink need not be a national color. What matters most is that the nine look good side by side on the landing page.
- Type follows `docs/type-system.md`: four sizes (40, 26, 20, 15), two weights, Source Serif 4 for reading and IBM Plex Sans for labels and buttons. Every piece of text takes one role from that document and looks the same wherever it appears. Do not introduce a size, weight, or style outside it; if a screen seems to need one, raise it with Reggie.
- Text in the language being learned is set at the same size as the English that explains it, tables included. A form is picked out by weight, never by color, and its English companion differs only by a quieter color. In an exercise the instruction is full color and every prompt is the quieter color, whichever language the prompt is in.
- Italics only for a word that is mentioned and not used; never for headings. No small capitals.
- A heading is never smaller than the text under it. The groups on the Settings page take the heading role.
- Strong weight is for headings, labels, and cited forms of the language. Instructions and attributions are never bold. Every attribution (a source, a speaker, a persona and accent, a caption) is set the same way, as a note.
- A course is divided into levels (A1 to C1), units, and sections, and the app always shows where the learner is among them. Name them the same way everywhere: "Level A1", "Unit 2: Nouns and Verbs", and "Level A1, Unit 2" for a section's place. In the contents of a course a level takes the heading role, a unit is text size and strong, and a section is text size and plain. The next section is marked by the Continue button on its row. A section behind the learner, finished or placed out of, carries a check in the language's ink and stays open for reference.
- The names of units are titles, in title case, like the names of sections.
- Section and page titles are in title case ("The Gender of Nouns"). Headings inside a part, outline entries, and labels are in sentence case.
- One text column, flush left. Only the plate that opens a section is centered.
- A page may scroll when its content belongs together in one piece; do not break a chunk up to fit the window. Use the window's empty space generously.
- Write like a mainstream, well-loved language textbook, and avoid the mannerisms of machine-written text. This applies to everything a learner reads and to the project's documents.
  - Name a thing literally. "Feedback: the corrected conversation", not "Debrief: the conversation, corrected". "The plural of nouns", not "Plurals are learned, not derived".
  - No appositive flourishes ("A, B"), no "X, not Y" contrasts, no aphorisms, no puffery, no coy or clever titles.
  - Use the ordinary textbook word: vocabulary, exercise, feedback, sample. Not items, debrief, specimen.
  - Prefer two plain sentences to one joined by a colon, semicolon, or dash.
- Instructions to the learner are imperative sentences ("Translate into German."), never fragments. Give no instruction where the part's name already says what to do.
- Spanish ink is `#C6361C` for now.
- Outside the lessons the app says as little as possible. It gives no advice, encouragement, reminders, or suggestions about how the learner is doing. It speaks up only when the learner must do something before going on, such as entering a key.
- No streaks, badges, mascots, reward sounds, or grade remarks on finished items. Scores appear only on the Scores page, which is reached from "Your data" in Settings. No other page shows a number for how well the learner did, the end of a test included. Learning a language means being comfortable making mistakes, so the app corrects them without keeping a visible tally.
- Artwork is human-made and public domain, approved by Reggie one image at a time, each with a one-line caption that says what it is. The book or collection is kept in the image's record, for the credits in the library.
- The caption stands below the artwork, set as a note. It does not appear on hover.
- A recording does not name its speaker, unless speakers from different countries are heard together.
- A correction is marked in the learner's own answer: the wrong words struck out in the quiet color, and the right ones written in after them, strong and in the complementary color.
- The logotype is Reggie's own drawing, `src/renderer/src/assets/jeronimo.png`. It holds only a shape, which the ink of the page fills.
- Choosing the artwork that opens a section:
  - Prefer a work that matches the subject of the section, even allusively or metaphorically.
  - Prefer a work made in the region of the language, or by someone from it.
  - Prefer a horizontal work, which fits the window better.
  - Draw on the master works that museums and Wikimedia Commons have released openly.
- Choosing the painting on a language's tile: it should be evocative and romantic in the old sense, in the academic oil style, by a painter who traveled to or lived in the country, and cropped to a level of detail similar to the other tiles.

## What the courses are about

The detail and examples are in `docs/spec.md`, under "Editorial vision". These rules cover readings, proverbs, conversations, listening, vocabulary examples, and exercises.

- The app is for any intelligent adult. No course is shaped around Reggie's own gaps. Every course has the same structure and approach, so that a learner placed anywhere in any language has a comparable experience. The sequence of a course is fixed, for the reasons given in `docs/spec.md`.
- The content teaches the culture along with the language, from its historical high points to the present day.
- Most of it is traditional and serious: the greatest writers, and the events, places, and works that educated people in that culture know.
- At least a quarter of it belongs to the twenty-first century. Everyday written forms, such as emails and text messages, carry much of this share and are part of every course.
- About 15% is long-tail: unexpected, funny, and not found in standard textbooks. It is still anchored in the language's own culture wherever it can be, and it still calls for the section's grammar and vocabulary.
- Nothing is overtly sexual, partisan, or occult. Politics and dictators are fair subjects as history and as satire. A course does not campaign.
- Facts are real and can be checked. Folklore is the actual folklore of a named people or place, with its source. Invented scenes are plainly invented, and no invented words are presented as a real quotation.
- A figure from the past may be played in conversation. A living person may be discussed and is not played.
- A writer still in copyright, such as Borges, is discussed, and linked where the text is online. The text itself is not copied in.

## Engineering rules

- TypeScript throughout; React inside Electron; SQLite for learner data; the open-source FSRS library for scheduling.
- A language is a folder of plain files (a language pack). Adding a language never changes code.
- Every outside service (language model, text-to-speech, speech-to-text, pronunciation scoring) sits behind an interface. Users supply their own keys; keys are stored locally and never committed, exported, or backed up.
- Automated tests run with no network and no keys.
- Only public-domain or openly licensed material is committed. Anything in copyright is linked, never copied in.
- License: PolyForm Noncommercial 1.0.0 for code, with the required notice naming Reggie Raye as originator. Fetch the official license text from polyformproject.org; do not write it from memory. Language packs carry a share-alike Creative Commons license because the Wiktionary data requires it.
