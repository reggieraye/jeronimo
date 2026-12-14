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
- Pages outside a language use ochre, from wheat to goldenrod. Inside a language one ink predominates (German crimson-brown, Russian slightly undersaturated Prussian blue, Spanish orange-leaning red); a complementary color appears only where contrast is needed.
- Type follows `docs/type-system.md`: four sizes (40, 26, 20, 15), two weights, Source Serif 4 for reading and IBM Plex Sans for labels and buttons. Every piece of text takes one role from that document and looks the same wherever it appears. Do not introduce a size, weight, or style outside it; if a screen seems to need one, raise it with Reggie.
- Text in the language being learned is set at the same size as the English that explains it, tables included. A form is picked out by weight, never by color, and its English companion differs only by a quieter color. In an exercise the instruction is full color and every prompt is the quieter color, whichever language the prompt is in.
- Italics only for a word that is mentioned and not used; never for headings. No small capitals.
- Strong weight is for headings, labels, and cited forms of the language. Instructions and attributions are never bold. Every attribution (a source, a speaker, a persona and accent, a caption) is set the same way, as a note.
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
- No streaks, badges, mascots, reward sounds, or grade remarks on finished items. Scores stay off the landing page.
- Artwork is human-made and public domain, approved by Reggie one image at a time, each with a two-line caption (what it is; the book or collection).

## Engineering rules

- TypeScript throughout; React inside Electron; SQLite for learner data; the open-source FSRS library for scheduling.
- A language is a folder of plain files (a language pack). Adding a language never changes code.
- Every outside service (language model, text-to-speech, speech-to-text, pronunciation scoring) sits behind an interface. Users supply their own keys; keys are stored locally and never committed, exported, or backed up.
- Automated tests run with no network and no keys.
- Only public-domain or openly licensed material is committed. Anything in copyright is linked, never copied in.
- License: PolyForm Noncommercial 1.0.0 for code, with the required notice naming Reggie Raye as originator. Fetch the official license text from polyformproject.org; do not write it from memory. Language packs carry a share-alike Creative Commons license because the Wiktionary data requires it.
