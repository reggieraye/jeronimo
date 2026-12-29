# Jeronimo build brief

Last revised on December 21, 2026. This says what is being built and where the build stands. `docs/design.md` holds the look, `docs/course.md` the courses, and `docs/decisions.md` the decisions in the order they were made.

## What it is

A local desktop app for learning languages to conversational fluency. One engine drives every language. The source is public under a noncommercial license. Each user downloads it. Until February 1, 2027, Reggie pays for everyone's use of the outside services. After that, each user supplies their own service keys and pays their own usage. Named after St Jerome, the influential polyglot.

- Users at launch: Reggie, who studies all nine languages, with Spanish and German first; his girlfriend Andrea, who studies Spanish; and his mother, who studies Polish. Each has a separate private profile. No comparison between profiles.
- Languages offered: Spanish, German, Russian, French, Italian, Polish, Ukrainian, Mandarin, and Arabic. A learner can add others at the end of the build. Spanish and German are built thoroughly, for immediate use. Each is written as a whole course from the start of A1, so that the app can take up any learner wherever placement puts them, including a learner who knows nothing. Reggie takes the placement test in both, like any other learner. The first few lessons of Russian are built to the same standard. The other six are stubs, with just enough content to make their tiles open. Every one of the nine gets a thorough placement exam, so that none has to be retrofitted later.
- Platforms: Mac first, then Windows.
- Study pattern: two kinds of session, one language at a time. A full session has reviews and new material, and lasts 20 to 120 minutes, 60 by default. The reviews are offered first and are begun by the learner. A review session only protects what is known, and lasts 5 to 20 minutes, 10 by default.
- Service budget: about $25 a month per user, monitored by a spend meter. 

- Audience: any intelligent adult. The courses share one structure and approach, and none is shaped around Reggie's own gaps. Those belong to his placement, and not to the course.

- The language of the course text. At A1 everything is explained in English. Short, repeated instructions change to the target language at A2, all instructions and simple definitions at B1, grammar explanations and corrections at B2, and everything in the course at C1. One setting keeps all course text in English. The app's own pages stay in English.
- One sequence for everyone. A learner chooses the regional variant, the minutes a day, the strictness of grading, and the passing threshold, and cannot change what a course teaches or in what order. The reasons are in `docs/course.md`, under "Why the sequence is fixed".

## Editorial vision

The content teaches the culture along with the language. Most of it is traditional: the greatest writers, and the events, places, and works that educated people in that culture know. At least a quarter belongs to the twenty-first century, much of it as emails and text messages. About 15% is long-tail: unexpected, funny, and not found in standard textbooks. Nothing is overtly sexual, partisan, or occult. The occasional vulgarity is fine, given their ubiquity and importance in communication. Full rules and examples are in `docs/course.md`.

## Learning design

- Items (sounds, script units, words, chunks, constructions) in a prerequisite graph, each tracked for recognition, cued production, and spontaneous production.
- Spaced review with FSRS. Parameters fitted to the learner carry across languages.
- A course is divided into the five levels A1 to C1, each level into as many units as the language needs, each of about five lessons closed by a review test, and each unit into lessons. The introduction to sounds and spelling is the first unit of A1. A unit takes about a month at 60 minutes a day.
- A lesson has eight parts, each on its own screen: header art, new items, grammar, reading, listening, speaking, debrief, test. On screen the learner sees textbook names for these: Plate, Vocabulary, Grammar, Reading, Listening, Conversation, Feedback, Test.
- Hard grammar from the start: rules stated outright with full paradigm tables. Open-ended exercises and tests, graded by a language model against a rubric. Pass mark 85%.
- Readings below intermediate: graded text for volume, plus short authentic canonical passages to gloss and learn by heart. Authentic text is the default from intermediate on.
- Conversation is turn-based voice with an illustrated, lightly animated character. No correction during conversation; a debrief follows, and every error becomes a review item. Pronunciation scoring is part of it and not optional. Lingolix is the recommended service for it because it is easy to sign up for, and Azure Speech is the alternative.
- Spanish: Mexican model for speaking; listening about 80% Latin American, 20% Spain, origin labeled. German has three standard varieties (Germany, Austria, Switzerland); the learner picks one as the model for speaking, Germany by default, and hears several speakers of it from the first day. Listening in the other two unlocks at intermediate. The Swiss German dialects are a separate matter from Swiss Standard German and are not offered.
- Placement: a test of reading, listening, writing, and speaking, about 15 minutes long. Each skill gets a level from A1 to C1 and a few sentences of feedback. The learner begins at the level of the weakest skill, but never more than one level below the next weakest, so that one weak skill does not send a strong learner back to the beginning. The test can be passed over: a learner who is new to the language begins at A1, and anyone can choose a lesson from the contents and begin there. Both are quiet links under the button that begins the test.
- The learner has one place in a course, the lesson to study next. Lessons before it carry a check, and lessons after it carry none. The place moves when a lesson's test is passed, or when the learner presses "Move my place here" in any lesson, earlier or later. Moving it deletes nothing. The app never suggests moving it.

## Screens

- First run: create a profile, add languages, set preferences, enter service keys, then the landing page.
- Landing (ochre): the Jeronimo logotype; one tile per language with a band in the language's ink, its name centered, an excerpt of a landscape painting, and a progress bar along the bottom; a settings link at the top right; the page scrolls at four or more languages, and its rows fill from the left. Every tile is an oil in one manner. The paintings are recorded in each pack's `art/art.json`.
- Scores: reached only from "Your data" in Settings. For each language, a score for each unit, a score for the whole course once three lessons have been tested, and a line graph of pronunciation by conversation. No other page shows a score.
- Settings: service keys, the placement test for each language the learner has added ("Take the test", "Retake the test" once it has been taken, or "Not written yet"), difficulty, data download, add or remove a language, backup location, spend meter. Removing a language takes a second click. Where the learner has progress in it, a line then says that the progress will be deleted, and offers the download.
- Contents (in the language's ink): the language's name, then a search field, then every level of the course. A language's tile always opens this page. When reviews are due, one line under the search field says how many and about how long they take, with a button that begins them. While reviews are due, that button is the dark one and Continue is outlined. Reviews never begin by themselves. Continue opens the learner's lesson at the first page of the part they left, in the ordinary lesson screen, so that they see where they are before they go on. The search field is one line with a magnifying glass at its left. It searches the whole course, including lessons ahead: vocabulary, grammar, lessons, readings, passages to learn by heart, and artwork. A result opens the lesson at its page. The level being studied is laid out with its units and their lessons, in a column 620 pixels wide, so that the name of a lesson keeps to one line. Every other level is one line with a mark at its right edge, and a click on the line opens or closes it. Lessons behind the learner, finished or placed out of, carry a check in the language's ink and can be opened. The next lesson carries the Continue button, which says Begin until the learner has opened a lesson of the course, and lessons further on are faint. A unit carries the check once all of its lessons do. Every written lesson can be opened, including those ahead, which lets a teacher look around. Opening a lesson away from the learner's place does not move the place or add to the reviews. Opening a tile leads here, after the day's reviews. There are none on the day of a placement test, and the first ones are explained here before they begin. Finishing a lesson returns here.
- Course Art (in the language's ink): every work of the course, from every level, grouped by level and unit, each with its caption. It is reached from the Contents page, where its link, "Course art", stands under the levels with a row of five small plates and no rule. One line searches the artwork by title, maker, year, and collection. Under it, one line of choices narrows the page to one level, and to the plates or the pictures in lessons. A click on a work enlarges it, with its caption and the lesson it belongs to.
- The end of a course (in the language's ink): once the learner passes the last test of Level C1, one page congratulates them in Reggie's words, closes with a line in the language, and shows the painting of the language's tile, whole. It is the one place outside a lesson's welcome where the app encourages. A link leads back to the contents.
- Review screen: one review to a page, with the left rail of a lesson. The rail holds the logotype, the learner's place in the course in three lines (they link to the contents), a rule, the name Review, and one line that counts the reviews, such as "Review 3 of 23". The reviews come from every lesson behind the learner, so no one lesson is named.
- Lesson screen: a left rail and one part. The rail holds, top to bottom: the logotype (links to landing), with a button beside it that closes and opens the rail; three lines that say the level, the unit out of how many, and the lesson out of how many (they link to the contents); a small box that searches the course, whose results stand in place of the page until the learner returns to the lesson; the lesson's name; its eight parts, each named at the level of a table of contents. The lesson's name is at the size of the text, strong, in the quiet color. The part being read has the full color of the text, parts already met are quiet, and parts not yet reached are faint. Any part can be opened, and opening a part ahead does not count as progress. No weight and no size marks the current part, and there are no Done, Now, or Next headings. The lesson progress bar sits at the foot. A Back control is always present.
- Backtracking: every finished part stays open, with a mark at each place an error was made. There is no separate notebook.
- "About Jeronimo", in the menu that bears the app's name, opens a window with the page the app is downloaded from, without its download button. The page is kept once, in `site/index.html`.
- On a Mac, the first three times an answer needs a letter such as ä or ß, or a mark such as ¿, a note under the instruction says how to type it. Each letter and mark is counted on its own. A click on a word in a vocabulary list says the word. The recordings of a list are made while the learner reads it, and kept, so that a click plays at once.
- Hover on a word shows a gloss stored in the language pack (no service call, works offline). A click opens that word's WordReference page when online. Nothing of WordReference's is copied in.
- Tile progress shows the learner's place on the A1 to C1 scale, in five equal parts with a subtle tick between them. The bar also moves page by page through the lesson at the learner's place.

## Look

- A 1950s pamphlet crossed with a mid-1990s DK book. Elegant, harmonious, never barren, never overstimulating.
- The logotype is a quill-style cursive in an eighteenth-century document hand. Reggie's drawing is the final mark. It takes the ink of the page it stands on.
- The palette, the type, and the spacing are in `docs/design.md`.
- Gender is not color-coded: the largest study (283 learners, 2015) found color alone no better than the plain article.
- No reward sounds at launch. One optional completion sound, recorded from something real, is the limit.
- Conversation characters come from public-domain books of national types and costume; an image model derives small per-section variants, generated once and cached. Candidate sources are tabled in the archived specification.

## Services and the relay

The app uses four outside services: a language model, text to speech, speech to text, and pronunciation scoring. Each sits behind an interface, so a provider can be changed without touching a course.

- A learner who enters their own keys talks to the providers directly. Nothing passes through anyone else, and this never changes.
- A learner with no keys uses Reggie's, through a relay. The relay is a small server that Reggie runs. It holds his keys, so that they are never inside the app, where anyone could take them out.
- The relay passes each request on and keeps nothing a learner writes or says. It counts what each installation spends, and it refuses once an installation or the whole trial reaches its limit. It lives with the download page in `site/`, and holds keys for Claude and for Azure Speech, which does the speaking, the listening, and the pronunciation scoring for learners without keys.
- The relay answers until February 1, 2027. After that the app tells the learner what Reggie has paid for them, and what to do to carry on, which is to enter keys of their own.
- With the relay, the app needs one outside address allowed on a school network, where it needed seven.

This replaces two earlier rules: that every user supplies their own keys, and that nothing runs on a server the project operates.

## Release

- The app is signed with an Apple Developer ID and notarized, so that a Mac opens it without a warning. It is downloaded as a disk image, from which the learner drags it into Applications. It is not offered in the Mac App Store for the time being.
- The app updates itself without a word. At launch it asks whether a newer version has been released, downloads it in the background, and becomes it when the learner next quits. Nothing about the learner is sent. Releases are few, because each update is the whole app.
- The app carries its artwork as AVIF. The JPEG files in the repository are the masters.
- Adults download it from a page of its own, with a few paragraphs by Reggie about the app.
- Students at SLS get it from the school's Self Service.
- Mac comes first. One app runs on Apple silicon and on Intel Macs, with macOS 12 or later, which covers MacBooks from 2015 on. For that the app is built on Electron 43, the last version that runs on macOS 12. A Windows installer is released beside it, unsigned. The Windows app has no menu bar. Because Windows has no held key for marked letters, a row of the letters that an English keyboard lacks stands at the foot of the page while an answer is being written.
- A recording that holds no sound is not sent to a service. The app names the microphone that gave none, and Settings offers a choice of microphone on a computer that has more than one.

## Where the build stands

See `docs/status.md`, which is rewritten at the end of every session.

## Build phases

Each phase ends with something Reggie can open. He approves before the next begins.

1. Shell and page. Repository, first-run setup, landing page, one static German lesson in the settled look, a font specimen page. Done when Reggie approves the look.
2. Engine. Data model, scheduler, review session, maintenance session, export, backup. Done when a simulated 60 days of reviews gives the expected intervals and an export restores into a fresh install.
3. Services. The four service interfaces, key entry, spend meter, cached audio, grading. Done when model grades agree with hand grades on at least 45 of 50 answers per language and the voices pass by ear.
4. Conversation. Push-to-talk, character, debrief, errors marked on finished parts. Done when a 10-minute Spanish conversation yields a debrief Reggie judges accurate, at the estimated cost.
5. Placement. The placement test for Spanish and German, with its feedback, the two other ways in, and the learner's place, which any written lesson can be made with "Move my place here". Done when Reggie has taken both tests and agrees with where each one puts him, and has moved his place back and forth with nothing lost.
6. Reggie's own units. Spanish B2, Unit 1, and German A1, Unit 1, each complete with its review test. Done when Reggie has approved every lesson of both units and has clicked through them.
7. Release. A signed Mac app, the relay, the download page, and the school's Self Service, as described under "Release". Before the app is signed, it is clicked through from first-run setup to the end of one lesson, with the `drive-app` skill. Then Windows, a guide to writing language packs, the first Russian lessons, and placement tests for the languages that lack one.
8. The whole courses. First a start at every level: the first unit at each of the other four levels of Spanish and of German, from their outlines, so that a learner placed anywhere can begin at once. Then the remaining units, a level at a time, beginning with the levels at which people are studying.
9. The courses that come next, and any language. The order of the course work is set by who will use it next: a class whose students take Mandarin, Spanish, and French. First come Levels A1 and A2 of those three. Andrea writes the Spanish on her own account, as a contributor, over a few weeks. Reggie writes the Mandarin and the French, and after them the German, as his usage allows. No new version of the app is built or published for this work until the A1 and A2 of one language are complete. A course written by a contributor is merged and used as a draft, with its label, before Reggie has reviewed it, as `docs/course.md` says under "Draft and certified courses". Two older pieces of work stay here. The German and Spanish lessons written before the single author's brief are checked against it: a learner walk-through of each unit, with faults in answers and wording patched in place, and a lesson rewritten only where its structure departs from the brief. And from the language menu and the first run, a learner can ask for a language that is not offered: Claude writes the course with the learner's own key, on the model of the finished ones, and the app marks it as experimental. The notice of updates that this phase once held is replaced by the silent update under "Release".
