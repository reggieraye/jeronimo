<!-- The brief used once, on December 22, 2026, to shorten every credit and to tell hedged readings plainly. Kept as the statement of both rules in working form. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Task: short source lines, and readings told plainly

You are editing the readings of a language course in <repo>. Your task names the section files you may edit (JSON in packs/<language>/sections/). Edit only those files. Read packs/README.md first for the format.

The director of the course, Reggie, read the readings and said two things. Both apply to every `reading` block in your files.

## 1. The line under a reading is one short credit

Under each reading the app prints its `source`. These lines have grown into footnotes, such as "The article gives the sum as 3,557.45 marks, and it says that Köpenick was then a town of its own near Berlin." He finds such remarks distracting and unnecessary. He wants, for example: "Written for this course, based on the Wikipedia article Hauptmann von Köpenick."

For every reading block:
- First keep the record. If the block has no `provenance` field, add one holding the old `source` exactly as it was (the same string, or the same { "target", "english" } pair). `provenance` is not shown to the learner. Put the field directly after `source`.
- Then write a new `source` of ONE short sentence, with no remarks, no page numbers, no dates of checking, no notes on wording or spelling, and no explanation of how something was measured.
  - A reading written for the course on real facts: "Written for this course, based on the Wikipedia article [Hauptmann von Köpenick](https://de.wikipedia.org/wiki/Hauptmann_von_K%C3%B6penick)." Name one article, or two joined by "and" where the reading truly rests on two. Use the articles the old source names.
  - A reading that is invented: "Written for this course."
  - A tale retold: "Retold from the Brothers Grimm, [Die Bremer Stadtmusikanten](link)."
  - A passage to learn by heart (`channel` "authentic") with an author: the author, the work, and the year, as in "Matthias Claudius, [Abendlied](link), 1779." A proverb, rhyme, or song: "German proverb", "Spanish children's rhyme", and so on, as now, with nothing after it.
- A link is written [name](https://…) around the name of the article or the work, and nowhere else. Build a Wikipedia link from the exact article title the old source names: https://<lang>.wikipedia.org/wiki/<Title with spaces as underscores, percent-encoded>. Use a Wikisource or other link only where the old source or the block's own text gives you the page; never invent an address. Where you have no address, write the name with no link.
- Where the `source` is a { "target", "english" } pair, keep it a pair and write both versions the same way, each in its own language ("Escrito para este curso, a partir del artículo de Wikipedia [Guernica (cuadro)](…)." / "Written for this course, based on the Wikipedia article [Guernica (cuadro)](…).").
- Never change the `title` or `paragraphs` of an authentic passage.

## 2. A reading tells its story plainly and boldly

He wrote: "It's no fun to read pussyfooting, tentative stories. You have a license to be bold, to entertain. This is a language learning app, not an encyclopedia." Where a fact is disputed between sources, "try to find the fact online if you can, and if it's not available, just commit to one version of the story."

Read every graded reading (and its `translation`, its questions, and the listening text of the same section where it tells the same story). Find the places where the text hedges, declines to say, or stops the story to explain a measurement or a doubt. Typical signs: "the article says", "it is said", "by his own account", "according to", "some say … others say", "it depends on how you measure", "nobody knows", a claim avoided where a plain one is commonly made, a name or number left out because sources differ. Compare with the old source line and with `provenance`: a remark there often shows what the text was softened to avoid.

Rewrite those sentences so that the story is told straight:
- Commit to the version that is most commonly told and best supported. You may check online (curl with the User-Agent "course-fact-check/1.0", no personal details; Wikipedia at https://<lang>.wikipedia.org/w/index.php?title=TITLE&action=raw; wait 20 seconds between requests and retry after 60 when refused). Do not state anything you believe to be false. A real surprise in the facts (for example, a gate opened against orders) is good storytelling: keep it.
- Keep the level: use only words the section already uses or teaches, the same tenses, and about the same length. Where you need a new word, add its gloss to the scratch file named in your task (same format as packs/<language>/glosses.json: lowercase key, `gloss`, `lemma`).
- Keep the `translation` in step, and fix any question or accepted answer that the change touches.
- A reading that already tells its story plainly is left alone. Do not rewrite for taste.

## Before you finish
- Each file still parses (python3 -m json.tool).
- `cd <repo> && npx vitest run tests/packs.test.ts` passes. Another agent is editing other files at the same time; if a failure names a file that is not yours, say so and leave it.
- English uses American spelling and the Oxford comma. Prefer two plain sentences to one joined by a colon, semicolon, or dash.

Final message, under 300 words: how many source lines you rewrote, each reading whose TEXT you changed with the sentence before and after in a few words, and anything you committed to that you could not confirm.
