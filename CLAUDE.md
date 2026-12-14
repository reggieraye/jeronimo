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
- Type follows a strict hierarchy: each size and weight means one kind of text. Labels and table headings carry weight, like mid-twentieth-century language textbooks. Italics only where strictly necessary, such as a word that is mentioned and not used; never for headings.
- Typeface: Source Serif 4 is the working choice for reading text and is not final. Labels, table headings, and buttons are IBM Plex Sans in sentence case, not small capitals. Plex stays a live alternative for notes and the section outline. Reggie decides by eye from the font specimen page.
- Text in the language being learned is set at the same size as the English that explains it, tables included. A form is picked out by weight, never by color, and its English companion differs only by a quieter color.
- A page may scroll when its content belongs together in one piece; do not break a chunk up to fit the window.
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
