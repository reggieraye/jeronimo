# Status

Where the build stands, what is unfinished, and the next step. Rewrite this at the end of every session. Decisions are in `docs/decisions.md`, and this document does not repeat them.

Last written on December 26, 2026.

## Where things stand

- **Phases 1 to 6 are done.** Phase 7, the release, can begin: Apple approved Reggie's developer account on December 24. See "Waiting for Reggie".
- **Phase 8 has begun**, one unit at a time, with the `write-unit` skill.

| Course | Written and approved | Draft |
| --- | --- | --- |
| German | A1, all five units (16 lessons). A2, Unit 1 (5 lessons) | None |
| Spanish | A1, Unit 1 (3 lessons). A2, Unit 1: the lesson on object pronouns. B2, Units 1 and 2 (10 lessons) | A2, "The Preterite and the Imperfect", and B1, "The Present Subjunctive", both written for a class on December 17 |
| Polish | The placement test. The four partners' portraits. All art of A1, Unit 1, and A2, Unit 1 | A1 through B2, with the draft labels off. See "The next step" |
| French | Three plates and the tile | Three lessons written for a class on December 17 |

- **Every reading** in German, Spanish, and French has a one-line credit with a link, and its full record in `provenance`.
- **Pictures in line** stand in most German and Spanish lessons. All artwork in the Polish pack is approved. The Mandarin tile is approved.
- **Commit after each unit.** Reggie has said to commit and push each time he was asked.

## The next step

Reggie judges search and the Artwork page, and gives his list of small faults in the app. Those are fixed next. Polish C1 and the check of the older German and Spanish lessons against the author's brief are in phase 9.

**Built on December 25, and waiting for Reggie's judgment:**

- **Search on the Contents page** (`src/shared/search.ts`, `src/renderer/src/parts/Search.tsx`). It is one line with a magnifying glass, which Reggie approved. It finds vocabulary, lessons, grammar, readings, passages to learn by heart, and artwork. A result opens its lesson at the page it is on, and that is not counted as progress.
- **Search in the lesson's left column.** It is a small box with a light border, between the level and unit above and the lesson's name below. Reggie chose the place and asked for the light border.
- **The Artwork page** (`src/renderer/src/screens/Artwork.tsx`), with its link and a row of five plates under the levels on the Contents page. A click enlarges a work. The main process serves small copies of pictures, as `pack://…?w=640`, and keeps them in `small-pictures` beside the learner's data. The first visit to the Polish page makes 214 of them and takes about five seconds.
- **A profile can be removed** from "Your data" in Settings.
- Claude saw search and the Artwork page working in the app. Nobody has pressed the removal of a profile in the running app.
- The mockups for search are at https://claude.ai/artifact/BX4iWer5KM5PwX2Q5MrZNJ.

**Built on December 26:** the page that closes a course (`src/renderer/src/screens/Farewell.tsx`), which no course can reach until its C1 is whole, and which Claude saw only through a temporary switch. "Retake the test" and "Not written yet" in Settings. The Artwork page keeps its list under an enlarged work, so that closing the work returns to the same place. Reggie has approved search and the Artwork page.

**The matcher** of typed answers now ignores a colon and a dash as well, because a dictation cannot make them heard (`src/shared/answers.ts`).

**Known weaknesses of search:** a short English word such as "by" brings a long list, because it stands in most captions. A form of a word is traced to its dictionary form only when the whole form is typed.

**Polish has no draft labels, and is not yet approved.** On December 25 Reggie had the labels taken off all of Polish for the time being. He has clicked through almost all of it and listened to it, and a native speaker will review it soon. Until he approves the units, treat them as drafts in every other way: no line in `docs/decisions.md` says they are approved. If the review finds faults, the mark `"draft": true` goes back on a lesson in `packs/pl/pack.json` only if he asks.

The pass over the early answer lists is done. The tales that rest on one source stay as they are told, by Reggie's decision of December 26 that stories stay stories.

Polish stands complete through B2. It is a Christmas present for Reggie's mother, who speaks some Polish and uses a Mac. The plan of the whole course is `docs/outlines/sequence-polish.md`: 41 units.

| Units | Where they stand |
| --- | --- |
| A1, Units 1 to 5. A2, Units 1 to 5. B1, Units 1 to 8. B2, Units 1 to 8 | Written, merged, proofread, given review tests, and walked through. The draft labels are off, and Reggie has not yet approved them. Twenty-six units, 128 lessons. A1 through B2 are complete |
| C1, Unit 1 | Written, merged, proofread, given its review test, and walked through on December 26. Its six files are drafts and carry the label. The later C1 units are listed in `packs/pl/pack.json` as unwritten, so that the course does not count as ended |
| C1, Unit 2 | Written, merged, proofread, given its review test, and walked through on December 26. Its six files are drafts and carry the label |
| C1, Unit 3 | Written, merged, proofread, given its review test, and walked through on December 26. Its six files are drafts and carry the label |
| C1, Unit 4 | Five authors began on December 26, in `.drafts/c1u4/s1` to `s5`. Units 5 to 15 are outlined in `docs/outlines/` and not begun. Every fact, passage, and plate in the outlines is from memory, for the authors to check |

### To take up Polish C1, when Reggie says so

1. **Look in `.drafts/`,** which Git ignores, so it exists only on this Mac. A lesson's folder is finished when it holds `section.json`, `items.json`, `glosses.json`, `art.json`, and `notes.md`. Write again any lesson whose folder is not finished.
2. **Merge** a finished unit in the order of its lessons, and go on as the list below says. Do what each `notes.md` asks under "For the merge".
3. **Write the units in order,** and outline C1 five units at a time before its authors start.

### How a unit is written now

The `write-unit` skill has the order of work, and the model and effort to pass for each agent: authors and review tests on Opus at high effort, proofreaders and outlines on Fable, walk-throughs and picture searches on Sonnet at medium effort.

1. One agent outlines a few units at once, with `tools/briefs/outline-polish-units.md`. Each outline fixes a "Core" of grammar and words for every lesson, so that authors can work at once and two units can be written together. Only C1 is not yet outlined.
2. One author for each lesson, with `tools/briefs/author.md` and `tools/briefs/language-polish.md`. An author of a unit whose earlier unit is not merged yet is told to read that unit's outline for its words.
3. `tools/merge-sections.py`, then `tools/add-unit.py`, then `tools/place-pictures.py`, then `tools/widen-glosses.py` with the glosses that the authors' notes ask to have widened, then `npm test`. The size test may ask for a lesson to be trimmed.
4. One proofreader for each lesson, with `tools/briefs/proofread-polish.md`, and one writer of the review test, with `tools/briefs/review-test-polish.md`. Install the test with `tools/add-review.py`.
5. One walk-through of the unit, with `tools/audit-brief.md`. Fix what it finds, and put anything general into the brief.
6. `tools/art-review-page.py`, and update the page "Jeronimo: New Art for Review".
7. Commit and push after each unit. Reggie has said to each time he was asked.

A wave of about twenty agents uses most of a five-hour allowance, and the limit stopped the work four times on December 22 and 23. An agent that the limit stops is resumed with a message and goes on from where it was.

### Waiting for Reggie

- **Two changes to the app,** raised on December 24 and not built. The first makes the example words in the tables of the sounds lessons say themselves on a click, in every course. The second makes a language's tile always open the Contents page, with the day's reviews started from one line there, and makes Continue open the lesson at the first page of the part the learner left. The second reverses the brief's rule that a tile opens the day's reviews first. They belong with the small faults that Reggie is collecting.
- **Apple.** Reggie's developer account is approved. To sign and notarize, he installs a Developer ID Application certificate, stores notarization credentials in the keychain with `xcrun notarytool store-credentials`, and gives Claude only the Team ID and the name of the profile.

- **The art.** The review page holds every unapproved Polish artwork, numbers 48 to 276, for A1, Units 2 to 5, A2, Units 2 to 5, all of B1, and all of B2. He has not answered on any of them.
- **Vulgar words.** The lesson "Vulgar Words, and Their Strength" in B1, Unit 8, is written as its outline planned. It names sixteen words plainly and ranks them. The rude and the very strong ones are for recognition only: no task asks the learner to say or write one, no recording holds one, and their two lists are marked `silent`, a new mark that stops the app from saying a list aloud. A proofreader made five English renderings as strong as the Polish. Reggie has not read it.
- **The units themselves.** He has read parts of Polish A1 in the app and has approved no unit.

After search and the small faults: Polish C1, and the Mac app for his mother. Whether she is to have the app with Polish through B2 before C1 is written has not been said. Telling her how to open an unsigned app is a last resort.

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
- **Sequence.** `docs/outlines/sequence.md` lists German and Spanish. Polish has its own, `docs/outlines/sequence-polish.md`.
- **The download before a removal.** Reggie did a few Polish exercises, downloaded his data, and saw Spanish in the file. The download is the whole profile by design, with every language. To check once Polish is written: that the Polish answers were in it too. If the line before a removal should offer one language alone, that is a new feature.
- **The picture-trimming tool.** Three authors report that `tools/trim-picture.py` announces a crop and leaves the file as it was, and that it takes a pale sky for blank paper. To look at.
- **Plates to look at.** On the review page, Gierymski's gate, Pankiewicz's vegetable market, and Kostrzewski's mushroom picking are small files. Gerson's Gdańsk is cut at the sides, Fałat's bear hunt was cropped by its author, and Matejko's "Union of Lublin" is a visitor's photograph with strong colors.
- **Titles without glosses.** Titles of readings now show glosses on hover. About ten title words in Spanish and ten in French have no gloss yet.
- **Not verified in Polish B1, Units 1 and 2.** Each lesson's `provenance` says what was not checked. A proofreader gave *Warszawiacy* a capital in the lesson on advice and regret, by the spelling rules of 2026, and no source could be opened for it. Whether the cubes with Canaletto's pictures still stand on Krakowskie Przedmieście is not checked. The plate of the lesson on *gdyby* is by Jerzy Kossak, who died in 1955. It is free in Poland since January 1, 2026, and is dated 1923 or 1928 by hand. The plate of the lesson on *przy-* and *wy-* is 1,400 pixels wide and shows the port of Hamburg, and the lesson is about Gdynia. The plate of the lesson on carrying is 806 pixels wide.
- **Not verified in Polish B1, Unit 3.** Each lesson's `provenance` says what was not checked. The lesson on beginning and ending gives two lines of Krzysztof Kamil Baczyński, who died in 1944, to learn by heart. His term in Poland ended before 1996, so the lines should be free in the United States too, and no lawyer has checked this. No dictionary could be opened for the kind of verb of *kazać* and *koronować*. The year in which the engraver Michał Starkman died is not known. Three details of the reading on Barbara Radziwiłłówna rest on the English Wikipedia alone.
- **Not verified in Polish B1, Unit 4.** Each lesson's `provenance` says what was not checked. The story of Wojtek the bear carrying crates at Monte Cassino is told as fact, and the English Wikipedia says it has been debated. The artists of two pictures in line, the dentist and the standing bear, are unknown. The plate of the lesson on the instrumental is 1,200 pixels wide. Two statements on the vocative rest on a proofreader's memory of the handbooks: a surname after *panie* stays in the nominative, and a first name alone is often left in the nominative in speech.
- **Not verified in Polish B1, Unit 5.** Each lesson's `provenance` says what was not checked. The proverb *Dobry towar sam się chwali* is given from memory, where the outline had *Dobre się samo chwali*, and no dictionary of proverbs was opened. That the driver of the black Volga was never found rests on an extract of one article. The plate of the lesson on *być* and *zostać* is by the German painter Adolph Menzel, and shows the ironworks at Königshütte, now Chorzów. Two plates are small: Gierymski's winter town is 1,122 pixels wide, and Peszka's Kołłątaj is 1,066.
- **Not verified in Polish B1, Unit 6.** Each lesson's `provenance` says what was not checked. The rules on headlines and set phrases of the news were written from knowledge, and a proofreader found them accurate. Two prints are given to Franciszek Kostrzewski on the strength of the initials F.K. and their category on Wikimedia Commons. The passage *Nauczając, uczymy się* stands where the outline had a proverb for which no source was found. The hot tea after the winter swim has no source.
- **Not verified in Polish B1, Unit 7.** Each lesson's `provenance` says what was not checked. The reading on Grunwald puts the loss of Gdańsk in 1309, and the town itself fell in November 1308. Two proverbs and a Gospel verse were seen only as extracts of Wikisource. The American dates in a conversation were not looked up. One row of the census table, on people under 18, is not in the provenance.
- **Not verified in Polish B1, Unit 8.** Each lesson's `provenance` says what was not checked. The rules on particles, on the three common errors of speech, and on the abbreviations of messages were written from knowledge, and proofreaders found them sound. The Youth Word of the Year of December 2026 is as its author found it. A stanza of Norwid in the last lesson comes from a page of Wikisource that is not proofread there. The plate of the lesson on diminutives is a pastel by Wyspiański, where the other plates are oils.
- **Not verified in Polish B2, Unit 1.** Each lesson's `provenance` says what was not checked. Three facts about the gold train of Wałbrzych rest on the English Wikipedia. That Chopin asked for his unpublished pieces to be burned rests on one source, and that the jar with his heart first stood in his sister's apartment is not in the provenance. The lesson on hearsay calls *ponoć* a word of talk more than of the news, and a proofreader doubts it. The plate of the lesson on reported orders is 1,077 pixels wide.
- **Not verified in Polish B2, Unit 2.** Each lesson's `provenance` says what was not checked. In the reading on Mickiewicz and Maryla a proofreader softened three statements that no source confirmed, and Maryla's reply to the poem is given as imagined. The sentences of Bruno Schulz were not compared with the edition a second time. The story of Czochralski's pen is told as fact, and Polish Wikipedia calls it a popular anecdote. The plate of the lesson on regret is 992 pixels wide, and the plate of the lesson on *jakby* is 1,216.
- **Not verified in Polish B2, Unit 3.** Each lesson's `provenance` says what was not checked. The two passages of Pilecki's report were compared across three transcriptions online, and no printed edition was opened. The line of the film "Wtorek" is given as Professor Miodek recalled it. The Nobel nomination of Rudolf Weigl in 1948 rests on one book. The rules on the style of a report and of minutes were written from knowledge, and a proofreader found them sound. The plate of the lesson on *-wszy* is a lithograph by Orda, where the other plates are oils.
- **Not verified in Polish B2, Unit 4.** Each lesson's `provenance` says what was not checked. Several facts about the Zygmunt bell and its ringers were not checked a second time. The stanza of Tuwim's "Dwa wiatry" was read in a transcription and not against the scan. The lullaby *Aaa, kotki dwa* is given in a short form, and a proofreader recommends the usual form, which repeats *szarobure*. The plate of the lesson on compound words, Pankiewicz's "Cab in the Rain", is very dark, and the plate of the lesson on augmentatives is 798 pixels wide. The lesson on the names of women's professions has no picture in line.
- **Not verified in Polish B2, Unit 5.** Each lesson's `provenance` says what was not checked. The workshop for plain Polish is said to have begun in 2012, and the outline and a proofreader's memory say 2010. The income figures of 1911 for the three partitions rest on one magazine. The reading on Samuel Adalberg says only that he died in November 1939, and both Wikipedias say that he took his own life. The lesson on *iż* has no picture in line.
- **Not verified in Polish B2, Unit 6.** Each lesson's `provenance` says what was not checked. The declension tables of the irregular nouns were written from knowledge, and a proofreader checked every cell. The double forms of the surnames *Gołąb* and *Kozioł* rest on a proofreader's judgment. The Kenigswein family in the reading on the Warsaw zoo is given two children, and a proofreader recalls more. The poem of Szlengel was copied from an article that quotes the 2013 edition. The plate of the lesson on place names is by Caspar David Friedrich, a German, and is 1,280 pixels wide. Andriolli's engraving of Maciek Dobrzyński is dark.
- **Not verified in Polish B2, Unit 7.** Each lesson's `provenance` says what was not checked. That the promises of politicians are called *szklane domy* rests on examples in a corpus, and no dictionary has the phrase. The reading on the housing estate at Żoliborz was not checked a second time. The lesson on the essay says that *Podsumowując, wiersze są ważne* counts as an error in an essay, and many guides to usage allow it. Bacciarelli's painting has no date in its record. The lesson on the review has no picture in line, because its author chose an engraving that the lesson on the summary already has. In the lesson on the formal letter, a dictation from a telephone call writes *pani* with a small letter, which is correct, just after the lesson teaches the capital of letters.
- **Not verified in Polish B2, Unit 8.** Each lesson's `provenance` says what was not checked. The reading on Memling's altarpiece says the Red Army found it in 1946, as the museum has it, and calls the people who examined it in Warsaw restorers. No authority was opened for one *się* serving two verbs. The stanza of Słowacki follows an edition of 1914, and an edition of 1909 has *mię* in its first line. The punctuation of Norwid's "W Weronie" follows a scholarly edition of 2003. That Kosacki thought of his detector before the war is not in the author's notes. The plate of the lesson on *się* is called an oil on the look of it. The lesson on old and new information has no picture in line, because its author chose a drawing that the lesson on questions has.
- **Not verified in Polish C1, Unit 3.** Each lesson's `provenance` says what was not checked. The lesson on the interview copies about 250 words of Marian Dąbrowski's conversation with Joseph Conrad of 1914. Two men of that name were journalists: the husband of Maria Dąbrowska, who died in 1925, and a publisher who died in 1958. Claude takes the interviewer for the first, from memory of Conrad's biography and because the couple lived in London in 1914, and opened no source that says so. If he was the second, the passage is protected in Poland until 2029 and must come out. The lesson on headlines quotes headlines of December 26, 2026, from three living newspapers, each a few words long, and its first passage follows a printed selection of 1998 that modernizes some spellings. The author of the sports report of 1928, signed M. S., is not identified. The authors' glosses for the lesson on the interview had their two fields the wrong way round, and 242 records were swapped back by script. A test now catches this. The plate of the lesson on the column is 891 pixels wide, and Weiss's *Demon* is not an academic oil. The art is numbers 267 to 276 on the review page.
- **Not verified in Polish C1, Unit 2.** Each lesson's `provenance` says what was not checked. The plate of the lesson on the abstract is Wyczółkowski's portrait of the surgeon Ludwik Rydygier, who campaigned against women doctors, in a lesson whose second passage is by Maria Skłodowska-Curie. Reggie should know this before he approves it. Her article on polonium follows a reprint of 1998, and the glosses of the minerals *kleweit* and *oranżyt* are inferred from their names. Baudouin de Courtenay's and Smoluchowski's passages in the lesson on the lecture are other texts than the outline named, because no scan of those could be opened. Śniadecki's text follows the edition of 1816. The title page of Kubala's second series, in an exercise of the lesson on the footnote, was not opened. The lesson on the impersonal style defines *kulig* as a ride behind one horse, and Gloger's entry describes a procession of sleighs. Three plates are small: Wyczółkowski's is 1,080 pixels wide. The art is numbers 257 to 266 on the review page.
- **Not verified in Polish C1, Unit 1.** Each lesson's `provenance` says what was not checked. Lessons 2 and 4 both tell of one family breakfast, and the two tellings differ: in Lesson 2 the boy cries at the kettle and the meal ends in silence, and in Lesson 4, which Hania tells, he cries when she shouts and everyone laughs. No fixed exercise rests on either. Four lessons have one or two invented readings in the reading part beyond the two passages that the C1 form names, and the authors of Unit 2 were told to keep to the form. Nobody has listened to whether the voice stresses *byliśmy*, *retoryka*, and *zrobilibyśmy* correctly in Lesson 3. Chopin's *Kurier Szafarski* in Lesson 5 follows the edition of 1955 as the National Chopin Institute gives it, and its link was not opened on the day. The labels of *kopnąć w kalendarz*, *pałaszować*, and *wyzionąć ducha* in Lesson 1 follow the outline, and present-day dictionaries differ. Three plates are small: Tetmajer's porch is 1,400 pixels wide, Bakałowicz's scribe is 1,200, and Mordasewicz's Sienkiewicz has a faint sheen at its upper edge. The art is numbers 247 to 256 on the review page.
- **Not verified in Polish A1 and A2.** Each lesson's `provenance` and the authors' notes say what was not checked. The proverb *Pies, który dużo szczeka, nie gryzie* has no opened source, and neither do the superstitions of A2, Unit 2, beyond popular articles.
- **English answer lists.** The lessons of A1 and of A2, Unit 1, were checked on December 26: 1,072 lists were read, and 21 answers that were not English were taken out. They are sound. A few literal renderings were kept as harmless, such as "How many years do you have?" for *Ile masz lat?*
- **The update notice** is approved and belongs to phase 9. Nothing of it is built.
- **Not seen in the app.** The welcome, the Begin button, the line before a language is removed, and the quicker playback of words are tested, and Claude has not looked at them in the running app.
- **French has no A1.** Its first lesson will need the welcome when it is written.

## Where things are

- The website deploys by itself on every push, at https://jeronimo-gamma.vercel.app/.
- Reggie reviews artwork on one artifact page, "Jeronimo: New Art for Review". Build it with `tools/art-review-page.py` from number 48, until he has answered. The numbers shift when artworks are added.
- The author's brief and its supplements are also on an artifact page, "Jeronimo: The Author's Brief". It was made before "section" became "lesson" and before several rules were added, so it is out of date.
- Lessons written and not yet merged are kept in `.drafts/`, which Git ignores.
- The scratch folders of the sessions are temporary. Every brief and tool is in `tools/`.
