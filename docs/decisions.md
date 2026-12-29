# Decisions

What Reggie has decided, newest first. Each line says what was decided and where it is written down. Add to the top.

## December 29, 2026

- A later lesson may tell again a subject that an earlier lesson told, at its own level. The French lesson on the pluperfect keeps the mail carrier Cheval's Palais idéal, which an A2 lesson also tells. `docs/course.md`, "Writing a lesson".
- A partner may play a figure from the past, as one plays Alexandra David-Néel in French B1. Reggie confirmed the rule that `docs/course.md` already had. The scenario says that it is a game, and the brief gives the partner no fact that a source does not give.
- On the Contents page, the Review button stands on the line that counts the reviews, with its middle on the middle of that line. The sentence that says what reviews are stands beneath the two, in lines of even length. `src/renderer/src/styles.css`, `.contents-due`.
- French goes on to Level B1 as soon as its A2 is written, without waiting for the A1 and A2 of Spanish and Mandarin. `docs/status.md`.

## December 28, 2026

- Version 0.1.3 is released at once for the Mac and for Windows, to mend what Reggie found on his PC. It goes out before he has seen the changes, by his word. `docs/status.md`.
- On Windows a row of the letters that an English keyboard lacks stands at the foot of the page, between Back and Continue, while an answer is being written. A press puts the letter in at the caret, and the Shift key gives the capital. A pack lists its letters under `letters` in `pack.json`. A Mac shows no row, because it has the held key. `docs/brief.md`, `packs/README.md`.
- A recording that holds no sound is not sent to a paid service. The app names the microphone that gave no sound. On a computer with more than one microphone, Settings offers the choice of one under "Microphone", and the choice is kept on that computer. `docs/brief.md`.
- The Windows app has no menu bar. `docs/brief.md`.
- A Windows installer is released with version 0.1.2, unsigned, and Reggie tests it on his own PC. The README says how to pass the warning that Windows shows for an unsigned installer. This reverses, for Windows, the earlier rule that the README does not tell people how to open an unsigned app. `README.md`, "Install".
- The course work that comes next is Levels A1 and A2 of Spanish, Mandarin, and French, for Reggie's class, whose students take those three. Andrea writes the Spanish over a few weeks. Reggie writes the Mandarin and the French, and then the German, as his usage allows. German comes after the three. No new version is built or published for this until the A1 and A2 of one language are complete. `docs/brief.md`, "Build phases", 9.
- Artwork is not a bottleneck. An author chooses it by written standards and does not wait for Reggie, and it is used unapproved with a draft course. He approves it when he certifies the course. The standards are written out as a list. `docs/course.md`, "Artwork".
- A course by anyone is merged and used as a draft before Reggie reviews it, with the word Draft where it applies. He hears that a level or a course is ready through a pull request, and then decides whether and how to make it official. `docs/course.md`, "Draft and certified courses", `CONTRIBUTING.md`, and the `vet-contribution` skill.
- The four pages of first-run setup are laid out as the Settings page is. A number has a short field with its unit beside it, and its range in a note below. The title stands a block above what follows. Every step begins at the same height. The row of Back and Continue stands on a band that reaches the foot of the window. `src/renderer/src/screens/FirstRun.tsx`.
- "Create a Profile" reads: "A profile is stored on your computer. Only you have access to your data." The Service Keys step keeps only its paragraph on the free period, and loses the two that explained the keys.
- Notes and the left column of a lesson are set in IBM Plex Sans. An early choice between the sans and the serif for them was never settled: Reggie's own copy remembered the sans, and every new install showed the serif. He had judged the left column in the sans throughout, so the sans is now what everyone sees, and the choice is removed from the code. Released as 0.1.2. `docs/design.md`, "Roles".
- The app is built on Electron 43 in place of 45, so that it runs on macOS 12 and reaches Macs from 2015 on. Reggie means to give his mother a MacBook of about that age. Electron 44 and later need macOS 13. The cost is that Electron 43 is the oldest version still maintained, and stops receiving security fixes when Electron 46 is released. Then the choice is to move on and drop macOS 12, or to stay. `package.json`, `docs/brief.md`, "Release".
- The authoring tools run on Windows as well as on a Mac, so that Andrea can write the Spanish course on her own computer. Their picture work goes through `tools/picture.mjs`, which uses `sharp`, a new development dependency that `npm install` brings. `tools/merge-unit.sh` became `tools/merge-unit.py`. Packaging the app still needs a Mac. `CONTRIBUTING.md`.
- Versions 0.1.0 and 0.1.1 are published on GitHub, on Reggie's word to take the releases from there. The second exists to reach macOS 12 and to prove that an installed copy updates itself, which it did.
- Arabic, Italian, Russian, Ukrainian, and Mandarin have placement tests, so every language has one. Each was written by one agent and proofread by another, and none has been read by a native speaker. The Arabic test is in Modern Standard Arabic without vowel marks. The Mandarin test is in simplified characters with no pinyin, and accepts traditional characters in answers. Claude chose both, and Reggie may change them. `packs/<language>/placement.json`.
- One Mac app runs on Apple silicon and on Intel Macs, with macOS 13 or later. `electron-builder.yml`.
- The app holds every language without its lessons and reads a course whole the first time it is wanted, so that it starts in the same time however many courses it carries. `src/main/packs.ts`.
- Course material from other people comes in on a branch, changes only the course, and is vetted before it is merged: the tests, `tools/vet-pack.py`, a proofreader on every lesson, a learner's walk-through, a reading against the editorial rules, and Reggie's own review of the art. `CONTRIBUTING.md` and the `vet-contribution` skill.
- A gloss on hover never gives an answer away, by Reggie's rule that anything that reads like a bug or makes a test too easy is out. A prompt in English shows no gloss: until now "I" showed the Polish word "i". An exercise can be marked `"glosses": false`, and the two exercises of `fast-speech` that ask the learner to correct or read a form written as it is heard are so marked. `docs/course.md`, "Writing a lesson", and `packs/README.md`.
- Sensitive material is not avoided. It is approached sensitively, with reasonable discretion and no hair trigger. Hostility toward a fictional people, the Nazis, or the guards of the Gulag is fine. Jokes about real people are welcome when commonly told and not terribly off-color. A joke about a living tyrant is allowed when it is not overtly mean-spirited and the context does not celebrate him. The course does not dwell on atrocities, and such an event is mentioned in passing and is not the focal point of a reading. No invented line is given to a living figure. `docs/course.md`, "Hard subjects, hostility, and jokes about real people".
- Seven changes to how a unit is written, from what went wrong in Polish C1: the merge helper is kept in `tools/merge-unit.sh`, a picture left out is an error, a conversation fits in about 14 turns, proofreaders check fixed exercises by a set procedure, the rules on hard subjects are written down, no more than about six agents run at once, and the notes on what was not verified move from the status document to `docs/unverified-polish.md`. `.claude/skills/write-unit/SKILL.md`, `tools/briefs/`.
- A lesson no longer says what a conversation cost. The spend meter in Settings is enough. `src/renderer/src/parts/conversation.tsx`.
- On the Contents page the search field always stands under the language's name, and the day's reviews under it. While reviews are due, Review is the dark button and Continue is outlined, because reviews come before new material. A page has one dark button. `docs/design.md`, "Rules that follow".
- The Contents page follows the rule of doubling: lessons 8 apart, units 24, and an open level about 48 clear of the next. They were 18, 41, and 81. `docs/design.md`, "Space".
- With more than three languages, the tiles of the landing page fill their rows from the left. `docs/brief.md`.
- The two lines of the caption under an enlarged work stand 4 apart, as the lines of one thing.
- A language's tile always opens the Contents page. The day's reviews are begun from one line there, "23 reviews, about 8 minutes", and never by themselves. Continue opens the lesson at the first page of the part the learner left, in the ordinary lesson screen. This reverses the brief's rule that a tile opens the day's reviews first. `docs/brief.md`, "Contents".
- The review screen has the left column of a lesson: the learner's place, a rule, the name Review, and a line that counts the reviews. It names no lesson, because the reviews come from every lesson behind the learner. `docs/brief.md`, "Review screen".
- In Settings, a language offered in one accent shows no accent choice. `src/renderer/src/screens/LanguageEditor.tsx`.
- The app updates itself and says nothing. At launch it asks whether a newer version has been released, downloads it in the background, and becomes it at the next quit. `electron-updater` is added for this. Reggie accepts updates of up to about 3 GB a few times a year. `docs/brief.md`, "Release".
- The update check is not described on the page about the app or anywhere a learner reads. It sends nothing about the learner, and the page already carries more technical detail than most readers want.
- The app carries its artwork as AVIF at quality 75. The JPEG files in the repository stay as the masters, and `tools/stage-packs.mjs` makes the copies when the app is packaged, with one small copy of each picture, 640 pixels wide.
- Courses stay inside the app, and are not downloaded one by one. Reggie can live with an app of 3 GB that holds everything, and the estimate for nine full courses is about 3.2 GB with the art as JPEG and about 2.3 GB with it as AVIF at quality 75. The plan for downloading languages is set aside unless the estimate passes about 3.5 GB.
- The app does not warn about privacy or offer switches for it. It is built to send as little as possible, so that no warning is warranted. What it does send is said once, plainly, where the app describes itself.
- AVIF at quality 45 is rejected for the artwork. Quality 60 was almost indistinguishable from JPEG to Reggie, and he wants a margin above it for sharper eyes.
- Jeronimo is not placed in the Mac App Store for the time being. The store requires the App Sandbox, which means porting and retesting where the app keeps its data, a second certificate and an installer, and a review of every release, and a reviewer may question an app that takes a learner's own keys or uses a relay. A notarized download opens with one dialog, which is enough for now. This is not permanent. `docs/brief.md`, "Release".
- The Mac app is downloaded as a disk image, in place of a zip. `electron-builder.yml`.
- The Mac app is signed with Reggie's Developer ID certificate and notarized through the keychain profile `jeronimo-notary`. No secret is in the repository. `electron-builder.yml`, `package.json`.
- Space follows two rules. Every distance is a multiple of 4 and one of the ten named spaces, and each step up in relation at least doubles the distance. The left column gives up its own measure of 22 and keeps to 20 and 40. `docs/design.md`, "Space".
- The lesson's name in the left column takes a shade a little paler than the quiet color, the quiet color mixed 88% with the paper. `docs/design.md`, "Outline name".
- The Artwork page has one line of choices under its search field: the levels, and all artwork, plates, or pictures in lessons. `docs/brief.md`.
- The link to the artwork reads "Course art", and the page is named Course Art. `docs/brief.md`.
- The draft labels come off all of Polish for good, C1 included. Reggie found no faults, and the course is good enough to ship. Faults that native speakers find are corrected as they come in. `packs/pl/pack.json`.
- The box that gives a word's English under the pointer takes the ink of the language, and so does the line under the word. The complementary color is kept for corrections. `src/renderer/src/styles.css`.
- Reggie approved all the artwork of the Polish course, numbers 48 to 385 on the review page. `packs/pl/art/art.json`.

## December 26, 2026

- The lesson's name in the left column is strong again, in the quiet color. `docs/design.md`, "The outline says where you are".
- While part of a lesson's page lies below the window, its last lines fade into the paper above Back and Continue, and the scroll bar keeps the ink of the language. Both stop when the end of the page is reached.
- The lesson's name in the left column keeps the size of the text and loses its weight, which read as too heavy. Nothing in the column is strong. `docs/design.md`, "The outline says where you are".
- Every course teaches the slang of the learner's variety: a little in B2, and at least one unit at C1. It is brief, and for understanding first. Reggie's words: "A user just definitely needs to know, if they're learning Mexican spanish, what que padre and chido and horale and dale and naco all mean." `docs/course.md`, "Levels, units, and lessons".
- In the left column of a lesson, the lesson's name is larger and strong, and the part being read is no longer strong. The part being read has the full color of the text, parts already met are quiet, and parts ahead are faint. This reverses the rule that weight marks the current part. `docs/design.md`, "The outline says where you are".
- In the left column of a lesson, the lesson's name is set as the rest of the column is, in the Outline role at 15, and no longer at the size of the text. No new role was needed. `docs/design.md`, "Outline".
- For a learner who already has a place, the opening of the placement test adds: "Your existing answers, scores, and reviews are all kept."
- A right answer in a review shows a check at the end of the field for a moment before the next card. `docs/brief.md`, "Screens".
- The opening of the placement test reads: "The test covers reading, listening, writing, and speaking. It takes about 15 minutes. The result will determine your place in this course, although you can change it manually if you wish."
- The magnifying glass of a search field has the quiet color of the words beside it.
- While part of a lesson's page lies below the window, its scroll bar takes the ink of the language. Built for Reggie to judge, and he has not yet said that it is enough.
- Siemiradzki's *Pochodnie Nerona* is approved as the plate of the lesson on idioms from the Bible and antiquity. `packs/pl/art/art.json`.
- Stories stay stories, in every course. A tale told as a tale is not softened, even where it is doubted. A sentence that reads as history reported, on a thin source, may carry a short qualifier. The doubted tales already in Polish stay as they are. Reggie's words: "in general keep stories story-ful". `docs/course.md`, "Writing a lesson", and the author's and proofreader's briefs.
- Polish C1 is taken up again on December 26, while the list of small faults waits for Reggie.
- A course closes with a message from Reggie, in his own words, on a page of its own after the last test of Level C1. The pack gives its last line in the language, and the painting of the tile stands below it, whole. The words stand for now, and he may change them. `docs/brief.md`, "Screens".
- In Settings, every language the learner has added is listed under "Placement tests". One with no test says "Not written yet", and one already taken says "Retake the test". `docs/brief.md`, "Screens".

## December 25, 2026

- The draft labels come off all of Polish for the time being. Reggie has clicked through almost all of it and listened to it, and a native speaker will review it soon. This is not yet his approval of the units. `packs/pl/pack.json`, and `docs/status.md`, "The next step".
- Phase 9 gains two pieces of course work: Polish C1, and a check of the older German and Spanish lessons against the author's brief. `docs/brief.md`, "Build phases".
- The search box in a lesson's left column has a light border, in the color of the rules, in every language.
- In a lesson, the search field is a small box in the left column. It stands in place of the rule, between the level and unit above and the lesson's name below. `docs/brief.md`, "Screens".
- On the Contents page, the link to the Artwork page stands under the levels with a row of five small plates, and with no rule. `docs/brief.md`, "Screens".
- A course has an Artwork page. It shows every work of the course, from every level, grouped by level and unit. A click on a work enlarges it. Artwork does not stand among the levels on the Contents page. `docs/brief.md`, "Screens".
- Search on the Contents page is one line under the language's name, with a magnifying glass at its left. `docs/brief.md`, "Screens".
- A profile can be removed. The control is the last line of "Your data" in Settings, and it takes two presses. Removal deletes the profile's coursework, keys, and recordings, and leaves any backup or download. Several profiles stay, as the brief has them.
- Polish C1 waits. Search is designed and built first, and then the small faults in the app that Reggie has been collecting are fixed. Polish stands at the end of B2. `docs/status.md`, "The next step".

## December 24, 2026

- The same holds for every work that is free in Poland: it may be quoted briefly in the Polish course, even where it is still protected in the United States. Reggie's words: "Poland's sequence should be built from the best that Poland has to offer." The two passages of Witold Pilecki's report of 1945 in B2, Unit 3, stay. `docs/course.md`, "Editorial vision".
- Lines of Julian Tuwim and of Konstanty Ildefons Gałczyński may be copied into the Polish course, from any poem of theirs. Both died in 1953, so they are free in Poland, and their poems published from 1931 on are still protected in the United States. Reggie accepts that, since the two are beloved and their estates have no history of suing. `docs/course.md`, "Editorial vision".

## December 23, 2026

- Search is wanted: a learner types a word or a grammar term and is taken to the lesson or the page. The next step is design mockups that show the range of content to be indexed. They wait until Polish is finished. `docs/status.md`, "The next step".
- The welcome is the app's own and the same in every course. It greets the learner by name, stands in the lesson the learner begins at, and keeps its last paragraph for the first lesson of a course. `docs/course.md`, "Writing a lesson".
- The titles of readings and listening pieces show their glosses on hover, except in a test.
- Going on with Continue from a page ahead of the furthest one counts as progress, so that the bar of a lesson no longer stops for good once a learner has jumped ahead.
- The mouth of a conversation partner moves 15% more.
- Authors and writers of review tests run on the best Opus at high effort. Walk-throughs and picture searches run on Sonnet at medium effort. Outlines and proofreaders stay on Fable. `.claude/skills/write-unit/SKILL.md`.

## December 22, 2026

- A lesson is the word for what the documents used to call a section. Lessons make up units, and units make up levels. The files and the code keep the name `section`.
- Every lesson of every language keeps within 20% of one norm for its size, and a test holds it. `docs/course.md`, "Writing a lesson".
- One author's brief serves every language, `tools/briefs/author.md`, with a short supplement for each language.
- Spanish is not built today. Polish comes first, through C1. `docs/outlines/sequence-polish.md`.
- The Mandarin tile is Thomas Daniell's view of the Dutch Folly Fort at Canton, cropped to the fort and the boats before it.
- Reggie asked for the whole Polish course to be built through C1 without stopping for approval of each unit. Every unit stays a draft until he has read it.
- The first lesson of every course opens with a welcome of about five sentences, in Reggie's voice. `docs/course.md`, "Writing a lesson".
- The first line of a caption keeps to one line, which is 89 characters at most, measured in the caption's own type. A test holds it.
- The button at the learner's place says Begin until the learner has opened a lesson of the course. `docs/brief.md`, "Screens".
- Before a language with progress is removed, one line says the progress will be deleted and offers the download. `docs/brief.md`, "Screens".
- A Swiss accent is enough for Swiss German. A speaker with no voice chosen at the learner's provider takes that provider's voice only if it is of the speaker's own accent. Otherwise the speaker keeps the voice chosen by ear, through the relay.
- The recordings of a list of words are made while the learner reads the list.
- Reggie approved the ten artworks of Polish A2, Unit 1, and the picture for the first lesson of A1: five plates and five pictures in line.
- The line by Jan Brzechwa, *W Szczebrzeszynie chrząszcz brzmi w trzcinie*, stays in the third lesson of Polish A1, with his name.
- Reggie heard the voices. The Polish voices are fine.
- The tiles keep one look. Each is an oil in the same manner as the others, whatever the painter's country, so the Mandarin tile changes from the Song handscroll to an oil of China. `docs/design.md`, "Settled rules".
- The About text carries a line that links to a form for feedback, at the end of "Learning Design", on the website, in the app, and in the README.
- The app will tell a learner when a newer version exists, with one line, "Update" and "Later", and three steps. It is built in phase 9. `docs/brief.md`, "Build phases".
- Telling people how to open an unsigned app is a last resort. The README does not mention it, and the GitHub page is not shared until Apple approves the account or the app is further along.
- The early mockups are in `docs/archive/mockups/`.
- The README holds the text of the About page, then a short Install lesson and the license. `README.md`.
- Where the build stands is kept in `docs/status.md`, rewritten at the end of every session. The brief no longer holds it.
- The method of writing a unit is the `write-unit` skill, with its briefs and scripts in `tools/`. The rules for a lesson stay in `docs/course.md` and are not repeated in `CLAUDE.md`.
- Reggie approved the eleven pictures in line for the German lessons, and the three plates and two pictures of Polish A1, Unit 1.
- Reggie approved the portraits of the four Polish partners: Modrzejewska for Zofia, Grocholska for Agnieszka, Korzeniowski for Marek, and Lipiński for Piotr.
- Reggie approved the twelve pictures in line for the Spanish lessons, the Polish tile, and the three French plates and the French tile.
- The users at launch are Reggie, for all nine languages, with Spanish and German first, Andrea for Spanish, and Reggie's mother for Polish. `docs/brief.md`, "What it is".
- Polish is built next, as a Christmas present for Reggie's mother. `docs/brief.md`, "Where the build stands".
- The documents keep no lists of open questions. Claude raises a pending decision in conversation. The two lists in the brief and the design document are removed.
- A course shows the best art of its culture. Artwork whose rights cannot be settled may be used, and is kept in `art/held/`, out of the public repository. Bilibin needs no such care, because his illustrations are in the public domain. `docs/course.md`, "Artwork".
- A reading is told plainly and boldly. Where sources differ, it commits to one version. `docs/course.md`, "Writing a lesson".
- The credit under a reading is one short sentence with a link and no underline. The full record moves to `provenance`. `packs/README.md`, "The credit under a reading".
- Every lesson is to have one or two pictures in line, as decided earlier today. Two searches were started for the German and Spanish lessons.
- In the corrected conversation, a word that was said wrongly is said rightly when it is clicked. It has no button.
- A gap is drawn as one line. The contents column is 620 pixels wide.
- Reggie approved German A2, Unit 1, and its five plates.
- German A2, Unit 1, is written as a draft: five lessons and a review test. It was proofread and walked through before Reggie saw it. `docs/outlines/german-a2-unit-1.md`.
- At A2 only the short repeated instructions are in the language. A longer instruction that names a tense stays in English. `docs/course.md`, "Writing a lesson".
- In the contents, only the level being studied is laid out. The other levels are one line each, and open on a click. `docs/brief.md`, "Screens".
- Reggie approved Spanish A1, Unit 1, the object pronouns lesson as rewritten for A2, and four plates: Goya, Meléndez, Sorolla, and the new photograph of Sor Juana.
- Spanish A1, Unit 1, is written as a draft: three lessons on sounds and a review test. It was proofread and then walked through by a fresh reader before Reggie saw it. `docs/outlines/spanish-a1-unit-1.md`.
- The plate of Sor Juana now uses a clean photograph in the public domain, and awaits approval.
- "About Jeronimo" in the app's menu shows Reggie's page about the app, without the download button. `docs/brief.md`, "Screens".
- Reggie approved German A1, Units 3 to 5, and Spanish B2, Unit 2. Phase 8 begins with Spanish A1, Unit 1, written one unit at a time.
- Vulgar words are taught from B1, sparingly, in scenes where a real speaker would use them, and in a table that says how strong each is. The strongest are left out. `docs/course.md`, "Editorial vision", "Limits".
- The Spanish lesson on object pronouns moves from C1 to A2, Unit 1. Its readings were written for C1, so it is a draft again until they are rewritten for A2. `packs/es/pack.json`.
- A rule that says "usually" names its common exception, where an exercise depends on it. `docs/course.md`, "Writing a lesson".
- A loose translation of an example is allowed. Harder languages often need one.
- Tests that cost money are welcome, up to 10 dollars a day. Each is aimed at a question. Nothing is tested wholesale.
- Tests have two fixed places in the build. A learner walk-through is run on every new unit before Reggie sees it, and a click-through of the app is run before every release and after any change to how a lesson is moved through. `docs/course.md`, "Writing a lesson", and `docs/brief.md`, phase 7.
- A test is handed in by a button that reads "Finish the test". A test with nothing written in it is not graded, and its answers are not shown.
- The conversation and its feedback are checked off in the left column only when a conversation was held.
- No pictures of furniture are shown. No set from one hand could be found, and the rule asks for one. `docs/design.md`, "Settled rules".
- Small pictures in line are added inside lessons, one or two to a lesson, over a list of words or before a reading. A picture stands over the text and never beside it. `docs/design.md`, "Settled rules", and `packs/README.md`, "Pictures".
- Every picture is trimmed to the edges of its ink before it is added, so that it lines up with the left edge of the text. `tools/trim-picture.py` does this. `docs/design.md`, "Settled rules".
- Reggie approved three wood engravings after Ludwig Richter: the wolf and the kids, wind and rain, and the Evening Song. The pictures of furniture wait for a better matched set.
- Anna's picture is Amalie Neumann, after Franz Krüger, and Klara's is Wilhelmine Schröder-Devrient, by August Weger. The housemaid and the self-portrait by Kollwitz are removed.
- A gap can be answered with the missing words or with the whole sentence, and a short answer is accepted with or without a capital. This was applied to every fixed exercise in the German, Spanish, and French lessons.
- In every lesson the vocabulary comes before the grammar, so that exercises use words already taught. A few new words may stand in a sentence to be read, as long as each has a gloss on hover. `docs/course.md`, "Section" and "Writing a lesson".
- Where more than one answer is right, every right version is accepted, or the exercise is graded as an open one. `docs/course.md`, "Writing a lesson".
- A dictation keeps words never seen in writing to a minimum. One is allowed where its spelling follows from its sound and its meaning is plain. `docs/course.md`, "Writing a lesson".
- Conversations, retellings, and compositions ask only for forms already taught. `docs/course.md`, "Writing a lesson".
- An explanation says "always" or "never" only where that is true of every case, and "almost always" where it is not. `docs/course.md`, "Writing a lesson".
- No letters are added to the interface for typing ä, ö, ü, and ß. On a Mac, a note says which key to hold down, the first three times such a letter is needed. Windows is still to be solved. `docs/brief.md`, "Screens".
- These rules come from an audit of German A1 by learner walk-throughs, run on December 22, 2026.
- A portrait of a conversation partner faces the learner, or nearly so, and is never in profile. The figure is very serious or a little comic, and never grim or lifeless. `docs/design.md`, "Settled rules".
- The approval of Käthe Kollwitz's self-portrait as Klara's picture is withdrawn. The housemaid who is Anna's picture is in profile, so she is replaced as well. Both stay in place until Reggie approves their replacements.
- A line that says its speaker is a woman or a man, such as "Ich heiße Anna", is read by a speaker of that sex. Each pack lists the patterns that show this. `packs/README.md`, "The placement test".
- Reggie approved eighteen plates from the review sheet: eleven German and seven Spanish. `packs/de/art/art.json` and `packs/es/art/art.json`.
- A photograph of an artwork that shows glare, or reads as a poor photograph in any other way, is not used. `docs/design.md`, "Settled rules".
- The painting of Sor Juana is wanted, and its photograph is refused for the glare along its top. The plate waits for a clean photograph. A photograph under a share-alike license may be used with a credit at the end of the caption.

## December 21, 2026

- German A1 has five units and 16 lessons, as outlined. `docs/outlines/german-a1-unit-4.md` and `docs/outlines/german-a1-unit-5.md`.
- While the release waits for Apple, the courses are extended along Reggie's own path: German A1 to the end of the level, and Spanish B2, Unit 2.
- Every word in a vocabulary list is said when it is clicked, at every level. It has no button. `docs/brief.md`, "Screens".
- Each pair of sounds has a "Hear both" button, which says the two words in turn before the learner chooses. `packs/README.md`, "Sounds".
- The space between one block of a page and the next is 64 pixels, where it was 72. This is the space above every heading. `docs/design.md`, "Space".
- The polish of the interface mostly stops. Sound teaching and the details of sequence come first. `docs/brief.md`, "Where the build stands".
- The plates of German A1, Units 1 and 2, and of Spanish B2, Unit 1, are approved.
- German A1, Unit 2, is approved, with its review test.
- Phase 6 is done when Reggie has approved both units and clicked through them. He has, and phase 6 is closed. `docs/brief.md`, "Build phases".
- Schwind's *Erl-King* is approved as the plate of "Word Order and Questions". Nudity of the kind found in academic painting is no reason to pass over a picture.
- On a page that teaches sounds, the learner hears and says words with the sound before choosing which of two words was played. This holds for every language. `packs/README.md`, "Sounds".
- Spanish B2, Unit 1, and German A1, Unit 1, are approved, each with its review test. Their artwork is not yet chosen.
- German A1, Unit 2, is written after them, beginning with "The Gender of Nouns" brought up to the model.
- A unit is roughly the same size in every level and every language. A learner's proficiency at the end of a level is roughly the same in every language. The number of units in a level follows from the language and from no fixed target, so a language that is harder for English speakers, such as Arabic, has more units. `docs/course.md`, "Levels, units, and lessons".
- Claude decides the sequence of each course. It follows respected textbooks and the published inventories for each level, and is checked against the themes of the College Board's AP courses. The units of Spanish and German are listed in `docs/outlines/sequence.md`.
- An outline carries no questions for Reggie. Claude settles them, and raises only an urgent decision in conversation.
- A standard religious text may be used as a reading.
- In Spanish, the lessons listed at C1 are replaced, and "Direct and Indirect Object Pronouns" moves to A2, Unit 1. In A2 and B1, the first unit keeps to one subject. The pack changes as each unit is written. `docs/outlines/`.
- Phase 6 ends with Reggie's own two units, Spanish B2, Unit 1, and German A1, Unit 1. The first unit at each of the other eight levels moves to phase 8, and is outlined now. `docs/brief.md`, "Build phases", and `docs/outlines/`.

- A unit's review test is a lesson with a test and nothing else, listed last in its unit. Reading aloud in it is practice and does not count. `docs/course.md`, "The review test of a unit".
- The German review test on sounds is passed at 90%, as outlined. Any test may ask for more than the learner's threshold.

- The look was refined by four rules: one frame on every screen, nothing shifts, near and far, and three kinds of control. `docs/design.md`, "The frame", "Controls", and "Space".
- The logotype has one size on every screen but the page of profiles. The large logotype on the landing page is gone.
- The left menu shows a check beside each part the learner has gone past. Its three lines of place carry no colons, and the lesson's name is at the size of the text.

- The left menu of a lesson can be closed and opened, with a button beside the logotype. It begins with three lines (Level, Unit of how many, Lesson of how many), then the rule, then the name of the lesson at the size of the parts. `docs/brief.md`, `docs/design.md`.
- Any part of a lesson can be opened from the left menu, including parts not yet reached. Opening one does not count as progress, and the parts between stay faint.
- A word or sentence is said with one press. "Hold to speak" is there from the start, and "Say it" is gone.
- The conversation partner has no caption and no line naming the persona and accent.
- On a language's contents page the logotype stays at the top while the page scrolls, with the Settings link at the top right.

- The first German unit, Sounds and Spelling, is approved as outlined, with about 25 words a lesson. `docs/outlines/german-a1-unit-1.md`.
- Two kinds of page teach sounds: telling two words apart, and saying a word and having it judged. Every language's first unit uses them.
- "The Gender of Nouns" is brought up to the model after the first German unit.

- The placement test takes about 15 minutes. Each part begins near the learner's level, one sentence is translated at each level, and the conversation lasts two minutes. `docs/course.md`, "Placement".
- The relay allows $15 a month for each installation and $300 in all.
- The download page names all nine languages and the way to add another. Both will be true before the app is made public, and the page is not published until then.
- The relay lives in the same Vercel project as the download page, in `site/api/`. It serves Claude and Azure Speech, counts what each installation uses, and stops on February 1, 2027. `docs/brief.md`, "Services and the relay".
- A learner who relied on the free period is told once, when it ends, what Reggie paid for them and what to do. The class code and the keys locked inside the app are gone.
- From B1, every lesson teaches a few fillers and interjections with its conversation, and the partner uses them. `docs/course.md`, "Writing a lesson".
- No photographs. Pictures are artwork only. Small drawings of everyday things may be shared by every course. `docs/design.md`.
- Dropdowns are drawn by the app in the type of the page.
- Size follows importance. The name of a field is set at text size, strong, and is never smaller than its value. `docs/design.md`.
- The app's icon is Reggie's J.

## December 17, 2026

- Reggie pays for every user's services until February 1, 2027, through a relay that he runs. This ends the rule that nothing runs on a server the project operates. `docs/brief.md`, "Services and the relay".
- The app is signed and notarized with an Apple Developer ID, and is not offered in the Mac App Store. `docs/brief.md`, "Release".
- Students at SLS get the app from the school's Self Service, and adults from a page of its own.
- A phone version and shorter lessons, which students asked for, are out of scope.
- The interface is polished on a branch, a few pages at a time, and Reggie says whether to go on or go back.
- Small engravings from old books may head readings and vocabulary pages. No generated images. `docs/design.md`.
- The planning documents are four: `CLAUDE.md`, `docs/brief.md`, `docs/design.md`, and `docs/course.md`. The original specification is archived.
- Order of work: Spanish and German for Reggie's own study, then Russian and French.
- A full session lasts 20 to 120 minutes and a review session 5 to 20, and each keeps its own length. `docs/brief.md`.
- A story is retold twice after a conversation, in 3 minutes and in 1. The retellings are not corrected, sent, or kept. `docs/course.md`.
- "Begin here" is gone. A learner with no place begins by pressing Continue, and one reading elsewhere can press "Move my place here".
- Every distance on a page is one of ten named spaces. `docs/design.md`, "Space".
- The first lesson of Spanish B2 is the model for every lesson. `docs/course.md`, "Writing a lesson".
- Si clauses are taught at B2. The C1 lesson in their place covers finer points.
- A lesson at B2 has about 40 vocabulary entries.
- From B2 the grammar is explained in the language, with one setting to keep everything in English. `docs/course.md`, "The language of the course text".

## December 16, 2026

- The names of the levels no longer appear under a tile's bar.
- Sentences to repeat in the placement test have at most ten words, and can be played twice.
- No reviews are offered on the day of a placement test, and the first reviews are explained before they begin.
- The accent dropdown is labeled, and French, Arabic, and Mandarin have accents to choose from.
- Each learner has one place in a course. The checks, the Continue button, and the tile's bar all follow from it. `docs/course.md`, "The learner's place".
- A skill's level in the placement test is the level to study next.

## December 15, 2026

- The sequence of a course is fixed. A learner cannot shift it toward one skill. `docs/course.md`, "Why the sequence is fixed".
- Scores appear only on the Scores page.
- A correction is marked in the learner's own answer, as an editor marks a manuscript.

## December 14, 2026

- The app is named Jeronimo. The code is under PolyForm Noncommercial 1.0.0, and the packs under a share-alike Creative Commons license.
- One part of a lesson to a screen. Mac first, then Windows.
