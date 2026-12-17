# Language app: map, sequence, and build spec

Dec 14, 2026 · @Reggie

## Decisions and constraints

One engine drives every language; a language is a content pack plus settings. The app is named Jeronimo. Its source is public under a noncommercial license, and it runs locally on a laptop. Each user downloads it, supplies their own service keys, and pays their own usage. It is built by Claude under Reggie's direction, and the settings below are Reggie's own, shipped as the defaults.

| Decision | Setting |
| --- | --- |
| Device | Laptop only: desktop layout, pointer and keyboard |
| Languages at launch | Spanish (polish), German (from zero), Russian (tile present, dormant) |
| Study pattern | 60 minutes a day on breaks and in summer; 10 minutes, 3 days a week, during the school year |
| Readings below intermediate | Two channels: graded text for volume, short authentic passages for the canon |
| Spanish | Mexican model for speaking; listening mix 80% Latin American, 20% Spain |
| German | Three standard varieties (Germany, Austria, Switzerland); the learner picks the model for speaking, several speakers of it from the first day; listening in the other two unlocks at intermediate |
| Conversation | Voice with an illustrated, lightly animated character; feedback after the conversation ends |
| Progress bar | Position on the European A1 to C1 proficiency scale |
| Offline | Reviews, readings, drills, and cached audio work offline; conversation and grading of open answers need a connection |
| Budget | $25 a month |

### The time budget

Years to a target level follow from hours needed and hours available.

```latex
Y = \frac{H}{D\,h + W\,m}
```

Y is years to the target. H is the hours the target needs. D is break and summer study days per year (about 100). h is hours per break day (1). W is school-year weeks per year (about 37). m is school-year hours per week (0.5). The denominator is about 118 hours a year.

| Target | Hours needed | Years if it were the only language |
| --- | --- | --- |
| German, intermediate (B1) | about 400 (approximate) | 3.4 |
| German, working proficiency | about 900 | 7.6 |
| Russian, working proficiency | about 1,100 | 9.3 |

The 900 and 1,100 figures are US Foreign Service Institute class-hour estimates for English speakers. Three consequences shape the design.

- Maintenance review adds nothing new. Its 30 minutes a week only protect what the breaks built.
- A per-language intensity setting scales the daily session, so a 6-hour day before a trip works without changing the course.
- Each session goes to one language in full; the daily hour is not split between active languages. Days given to a second language stretch the years above in proportion.

## App map

Nine screens cover the whole app, and every language reuses the same five under its own home.

*Diagram: Every language uses the same five screens under its own home (app map · 9 screens, one section template)*

A first run starts at setup and ends on the landing page. A tile there opens that language's home; the first visit to a language detours through placement. Daily reviews open each session before the section parts.

| Screen | Holds | Leads to |
| --- | --- | --- |
| Landing | One tile per started language: a band in the language's ink with its name centered, an excerpt of a landscape painting, and a progress bar along the bottom. A settings link sits at the top right, and the page scrolls once there are four or more languages | Language home, setup and settings |
| Placement | A test of reading, listening, writing, and speaking, then a level and feedback for each | Language home |
| Language home | The next section, with its header art; the left rail | Section, maintenance review, library, settings |
| Section | Eight parts, each on its own screen: header art, grammar, new items, reading, listening, speaking, debrief, test | Next part, or back to any finished part |
| Maintenance review | A 10-minute review-only session for school weeks | Language home |
| Finished parts | Every finished part stays open from the rail, with a mark at each place an error was made; a finished test reopens with its answers | That part, at the spot of the error |
| Library | All readings and audio met so far, and the credit line for every artwork | The source page, when online |
| Settings (per language) | Accent mix, speaking model, daily minutes, intensity, background color, voice choices | Language home |
| Setup and settings | On first run, four steps: create a profile, add languages, set preferences, enter service keys. Afterward the same screen holds data export, backup location, the monthly spend meter, and learner parameters shared across languages | Landing |

The left rail holds, top to bottom: the Jeronimo logotype, which links to the landing page; the section's name; its eight parts, each named at the level of a table of contents; and the section's progress bar at the foot. The part being read carries weight, parts already met are links back, and parts not yet reached are faint. It holds nothing else.

## Interface and typography

The page is a 1950s pamphlet crossed with a mid-1990s DK book: serif type, a strict hierarchy, generous paper, and artwork as the only ornament. There is no spine, no table of contents, no streak, badge, mascot, or sound effect.

### Settled rules

The mockups on the design canvas gesture toward this interface and its information structure; they are a direction, not a specification. These rules are settled.

- Less is more. Each screen holds close to one element, with easy wayfinding to the rest of the sequence. No screen has a black background.
- The name Jeronimo is a quill-style cursive logotype in an eighteenth-century document hand. It links to the landing page.
- Labels and table headings carry weight, in the manner of well-typeset mid-twentieth-century language textbooks.
- Italics appear only where strictly necessary.
- Finished items carry no pass or grade remark.
- Progress is a bar at the foot of the rail, never a count of parts.
- Articles are not color-coded by gender. The largest study of the method (283 learners, 2015) found color alone no better than the plain article.
- Hovering a word shows a gloss stored in the language pack, with no service call. Clicking opens that word's WordReference page when online. Nothing of WordReference's is copied into the app.
- There are no reward sounds at launch. One optional completion sound, recorded from something real, is the limit.
- Scores appear only on the Scores page, reached from Settings. A test ends by saying whether it was passed, with a list of what to fix.
- Each user has a separate profile, private by default, with no comparison between users.
- A tile's progress bar shows the learner's place in the course, so a long gap does not read as failure. The bar has five equal parts, one for each level, with a subtle tick between them. The levels differ in hours, but an even bar reads the same way for every learner, wherever placement puts them.

### Type hierarchy

Each level is used for one kind of text and nothing else, so size and stroke always tell the reader what they are looking at. The table below is the first draft; `docs/type-system.md` replaces it.

| Level | Used only for | Setting |
| --- | --- | --- |
| Section title | The name of a section | Serif, 40 px, roman |
| Part heading | The eight parts of a section | Serif small capitals, letterspaced, 17 px |
| Rule heading | The name of one grammar rule | Serif italic, 22 px |
| Body | Explanation in English | Serif, 18 px on a 28 px line, about 66 characters wide |
| Target text | Anything in the language being learned | Serif, 20 px, full-strength ink |
| Gloss | Translations and notes, set in the margin | Sans, 13 px |
| Label | Rail links, credits, accent origin | Serif small capitals, 17 px, full-strength ink over a hairline rule |

Fonts are bundled with the app so they work offline. They must cover Latin and Cyrillic now and leave a path to Chinese. Candidates: Source Serif 4 for the serif, IBM Plex Sans for the sans, Noto Serif CJK later. The final pair is chosen by eye from a specimen page in the first milestone.

### Page

- One section is eight parts, each on its own screen holding close to one element.
- The left rail is fixed and holds only the items listed in the app map.
- Each language has its own muted pastel paper color, set in its settings. Pages outside a language run from wheat to goldenrod. Spanish is an orange-leaning red, German Prussian blue, Russian russet brown, French purple, Italian olive, Polish crimson, Ukrainian sky blue, Mandarin emerald green, and Arabic goldenrod. Within a language that color predominates, and a complementary color appears only where contrast is needed.
- Backtracking is always possible. Every completed section stays readable in full, and a small mark in the margin shows each place an error was made. The rail's list of finished parts leads back to them.

### Artwork

- Every section opens with a human-made vignette, engraving, cartouche, or sketch tied to that language, set at full column width.
- A one-line caption stands below the artwork and says what it is. The book or collection it comes from is kept in its record and listed in the library.
- Low-frequency concrete vocabulary (bruise, puddle, drip) is taught on labeled picture plates in the DK manner, since an image is the strongest memory cue for a concrete noun.

### Conversation partner

Each persona is an illustrated bust in the column. Motion is limited to blinking, a slight sway, and a mouth that opens with the loudness of the voice. A label beneath gives the persona's name and where the accent is from. The characters are found human-made artwork where something fit for purpose exists; where nothing is findable, model-drawn characters will do.

### Character sources

One publishing genre supplies four of the nine languages: the illustrated books of national types issued between 1840 and 1855, each plate a single standing figure on blank paper. The other five come from costume books and portrait albums built the same way. All are out of copyright by age.

| Language | Source | Fit | Scans |
| --- | --- | --- | --- |
| French | Les Français peints par eux-mêmes (Paris, 1840 to 1842), type plates by Gavarni and others | The original of the genre; a full-page figure per social type | [Wellcome Collection](https://preview.wellcomecollection.org/works/mjym34am), Project Gutenberg |
| Spanish | Los mexicanos pintados por sí mismos (Mexico City, 1854 to 1855), lithographs by Iriarte and Campillo | 33 Mexican types, matching the Mexican speaking model. Los españoles pintados por sí mismos (Madrid, 1843 to 1844) covers Spain | [Internet Archive](https://archive.org/details/espanolespinta01madr), [The Met](https://metmuseum.org/art/collection/search/353981) |
| German | Wien und die Wiener, in Bildern aus dem Leben (Pest, 1844), steel engravings by Mahlknecht after Böhm | Single trade figures: coachman, tailor, woodcutter. Viennese, not north German | [Wien Museum, free of restrictions](https://sammlung.wienmuseum.at/en/object/521567-schneider-illustration-aus-wien-und-die-wiener-in-bildern-aus-dem-leben-hg-von-adalbert-stifter-pest-1844) |
| Russian | Nashi, spisannye s natury russkimi (St Petersburg, 1841 to 1842), drawings by Timm and others | The Russian member of the same genre | Scan not yet located |
| Polish | Zbiór rozmaitych strojów polskich, or Costumes polonais (Paris, 1817), drawn by Norblin, engraved by Debucourt | About 50 single-figure aquatints of Polish dress | [Fitzwilliam Museum](https://data.fitzmuseum.cam.ac.uk/id/object/204036), Biblioteka Narodowa |
| Italian | Usi e costumi di Napoli e contorni (Naples, 1853 to 1858), plates by Palizzi and others | 100 engraved costume plates. Neapolitan, not pan-Italian | [ETH Zürich e-rara](https://doi.org/10.3931/e-rara-22937), British Library |
| Ukrainian | Slastion's 55 pen drawings for Shevchenko's Haidamaky (St Petersburg, 1886) | The weakest match: narrative scenes, so a figure must be cut from its setting | [British Library Endangered Archives](https://eap.bl.uk/archive-file/EAP657-2-2-1), Wikimedia Commons |
| Mandarin | Wanxiaotang huazhuan (1743), by Shangguan Zhou | 120 full-length imagined portraits in line woodblock, isolated by design | [The Met](https://www.metmuseum.org/art/collection/search/60763), [Minneapolis Institute of Art](https://collections.artsmia.org/art/12800) |
| Arabic | Lane, An Account of the Manners and Customs of the Modern Egyptians (London, 1836), woodcuts from Lane's own drawings | Single figures in line. Egyptian only, and an English visitor's view | [Wellcome Collection](https://preview.wellcomecollection.org/works/txbm7v29), [Project Gutenberg](https://gutenberg.org/ebooks/70796) |

- These are matched from catalog descriptions; the individual plates have not yet been looked at. The next step is a contact sheet of three candidate figures per language for Reggie to choose from.
- Type books trade in caricature, and some plates are ethnic stereotypes. Each figure is chosen individually, never taken as a set.
- The techniques differ (wood engraving, steel engraving, lithograph, aquatint, woodblock). Rendering every figure as one-color line on the paper tint, cropped to the same framing, makes them read as a family.
- An image model derives each section's variants from the chosen figure: a change of glance, expression, or prop. Variants are generated once, approved, and cached, not drawn live, so they work offline and stay consistent. Their captions read "after" the source.

## Learning sequence

The course is a graph of items, a memory estimate for each item, and a scheduler. The sequence is the order in which the scheduler releases items, so a beginner and a polisher run the same program from different starting points.

### Items

An item is one learnable unit. Every item carries a frequency rank, a level (A1 to C1), and the items it depends on.

| Item type | Example | Notes |
| --- | --- | --- |
| Sound contrast | German u versus ü | Trained by telling pairs apart, then producing them |
| Script unit | A Cyrillic letter | Characters and tones reserved as further types for Mandarin |
| Word | der Tisch, die Tische | Nouns are always one item with article and plural |
| Chunk or routine | Spanish greetings and leave-takings | Learned whole, analyzed later |
| Construction | Dative after mit | One grammar rule with its paradigm |

Each item is tracked in three skills: recognition, cued production (typed or spoken on a prompt), and spontaneous production (used unprompted in conversation). Conversational fluency is the third.

### Memory model

```latex
p_i(t) = 0.9^{\,t / S_i}
```

p\_i(t) is the probability of recalling item i. t is days since it was last retrieved. S\_i is the item's stability: the days it takes recall to fall to 90%. A success lengthens S\_i and a failure shortens it. The scheduler is FSRS, the open-source algorithm used in Anki, whose curve has a slightly heavier tail than this approximation.

```latex
t^{*} = S_i \, \frac{\ln r}{\ln 0.9}
```

t\* is the wait before the next review. r is the target retention: the recall probability at which a review is due. On breaks r is 0.9, so the wait equals S\_i. During the school year r is 0.8, so the wait is about 2.1 times S\_i and the review load roughly halves.

### Levels, units, and sections

A course is divided three ways, as a textbook series is. The level says how far the learner has come. The unit and the section say what is being studied now.

| Division | What it is | Size |
| --- | --- | --- |
| Level | One of the five levels A1, A2, B1, B2, and C1. These are the levels on the tile's progress bar | Several months of daily study |
| Unit | A run of about five sections on related grammar, closed by a review test | About 25 hours, so about a month at 60 minutes a day |
| Section | One grammar topic, described below | About 5 hours, so 5 days at 60 minutes |

The number of units in a level follows from its vocabulary. The figures are estimates until the packs are written.

| Level | New items | Sections | Units | Test at the end of the level |
| --- | --- | --- | --- | --- |
| A1 | 1,000 | 25 | 5 | Dictation and a 10-minute conversation on prepared topics |
| A2 | 1,000 | 25 | 5 | 15-minute conversation on prepared topics |
| B1 | 1,500 | 38 | 8 | 20-minute unprepared conversation |
| B2 | 1,500 | 38 | 8 | 30-minute unprepared conversation |
| C1 | 3,000 | 75 | 15 | Oral exam against C1 descriptors |

The method changes with the level. In A1 and A2 the 2,000 most frequent word families and all core morphology are taught outright with paradigm tables. In B1 and B2 the course reaches 5,000 families and complex syntax, and authentic text becomes the default. C1 is error-driven repair, long-tail and academic vocabulary, register, and speed.

Each course opens with an introduction to sounds and spelling, which is the first unit of A1. It trains the sound contrasts with many voices and teaches the script, about 300 words, and survival chunks. It takes about 20 hours and ends with a dictation of simple sentences at 90%. It is a unit like any other, and is not a level of its own.

### Section

A section is the unit of the course: one grammar topic, about 40 new items, two readings, one listening piece, one conversation scenario, and one test. It is about 5 hours of work, so 5 days at 60 minutes.

1. Header art.
2. Grammar. The rule is stated outright with full paradigm tables, then drilled with open-ended exercises: translate into the language, transform sentences, write paradigms from memory.
3. New items. Each is met in a sentence and enters the review queue.
4. Reading. One graded text, then one short authentic passage with marginal glosses, which can be set to learn by heart.
5. Listening. The audio of a reading, followed by dictation.
6. Speaking. A conversation scenario built to force the section's items, then a retelling of the same story twice, in 3 minutes and in 1. The retelling is recorded for the learner to hear, and is not corrected, sent, or kept.
7. Debrief. The transcript with errors tagged; every error becomes a review item.
8. Test. Translation both ways, dictation, a short composition, and spoken answers, graded against a rubric. The pass mark is 85%, and failed items return to the queue.

Graded texts are held to a coverage floor.

```latex
c = \frac{k}{n} \ge 0.95
```

c is coverage. n is the number of running words in the text. k is how many of those are items the learner currently recalls with probability 0.9 or better.

### Daily session

Reviews open every session. Minutes for a 60-minute day:

| Part | A1 and A2 | C1 |
| --- | --- | --- |
| Reviews | 15 | 10 |
| Grammar and new items | 20 | 8 |
| Reading and listening | 12 | 17 |
| Conversation and debrief | 8 | 15 |
| Fluency retelling | 4 | 4 |

The intensity setting scales every part in proportion; reviews are capped by what is due.

### Maintenance review

A full session is from 20 to 120 minutes, 60 by default, and a review session is from 5 to 20, 10 by default. Each keeps its own length. Maintenance review is 10 minutes, 3 days a week, reviews only, ordered by how frequent the item is and how close it is to being lost. A session fits about 75 reviews at 8 seconds each, so 225 a week.

```latex
N \approx \frac{R \, \bar{t}}{7}
```

N is the number of items maintenance review can keep alive. R is reviews per week (225). t-bar is the average wait between reviews in days. At an average wait of 60 days, N is about 1,900 items, roughly two levels of the course. Beyond that, the least valuable items lapse and are relearned at the next break.

### Placement

Every learner takes the same test, about 20 minutes long. It covers four skills.

| Skill | Minutes | What the learner does |
| --- | --- | --- |
| Reading | 5 | Marks which words are known, from samples of the frequency bands with invented words mixed in, then answers questions on short passages that grow harder |
| Listening | 5 | Answers questions on recordings that grow harder, and writes down sentences |
| Writing | 4 | Translates sentences that grow harder, and writes one short message |
| Speaking | 6 | Repeats sentences of growing difficulty, none longer than about 18 syllables, each played up to twice, then holds a conversation of about three minutes |

Each part begins easy and stops once two levels in a row are missed or a task is left blank, so a beginner is finished sooner. The first page offers two other ways in, as quiet links under the button that begins the test. "I am new to this language" begins at A1. "Choose where to begin" opens the contents of the course.

Each skill gets a level from A1 to C1 and a few sentences of feedback that say what is sound and what to work on. The level is the one to study next, which is the first whose tasks the learner cannot yet do. A level counts as known when 70% of its tasks are right, and one level missed between two that are known is taken for a slip. In writing and speaking, the translated and repeated sentences give one level and the language model gives another to the message and the conversation, and the two are averaged. These levels appear at the end of the test and afterward on the Scores page.

The learner begins at the first unit of the level of the weakest skill, but never more than one level below the next weakest. For example, a learner at C1 in reading and B2 in listening and writing, but A2 in speaking, begins at B1. The weakest skill decides because every section calls on all four. The limit is there because a learner with one weak skill would be bored by a course far below the others.

The learner can begin elsewhere if the result seems wrong, and can take the test at any time from Settings, where each language has one line for it. Errors made in the test become review items, which are first offered the day after.

### The language of the course text

The course passes gradually from English into the language being learned. Adults learn grammar faster when it is explained in a language they know, so the change begins with the text that is easiest to follow.

| Level | What changes to the target language |
| --- | --- |
| A1 | Nothing |
| A2 | Short instructions that are repeated often, such as "Translate" and "Listen" |
| B1 | All instructions, and simple definitions of vocabulary |
| B2 | Explanations of grammar, and the explanations given with corrections |
| C1 | Everything in the course |

Settings holds one choice, "Language of the course text". It offers the gradual change, which is the default, or English throughout. There is no control for this on the pages of a section. Glosses on hover stay in English at every level. The pages outside a course stay in English.

The packs therefore carry both versions of this text wherever a level calls for it. The setting is added in milestone 6, with the first units that need it.

### Why the sequence is fixed

A learner cannot shift a course toward vocabulary, conversation, or any other part of it. Sliders that would do this were considered on December 15, 2026, and left out for now.

- The parts of a section depend on one another. The reading uses the section's vocabulary, the conversation calls for its grammar, and the test covers all of it. With less of one part, the others stop working.
- Placement means the same thing for everyone only if everyone at a level has covered the same ground.
- Learners tend to turn down the skill they are weakest in, which is the one that holds them back.
- The app already adapts to each learner in ways that rest on evidence. Placement sets the starting point, the scheduler spaces reviews by what is being forgotten, and every error in conversation becomes a review.

The choices that remain are the regional variant, the minutes a day, the strictness of grading, and the passing threshold. The question is worth reopening once the courses hold more practice than one learner needs. An emphasis could then choose among extra practice without touching the sequence.

### The learner's place

A learner has one place in each course: the section to study next. Everything the app shows about progress follows from it, so there is nothing else to keep in step.

- A section before the place carries a check, whether it was finished or skipped. A section after it carries none.
- The Continue button stands at the place.
- The bar on the tile is filled up to the place. A level is a fifth of the bar, and each of its sections is an equal share of that fifth. The bar moves page by page through the section at the place.

Four things move the place.

| What happens | Where the place goes |
| --- | --- |
| The placement test is taken | The first section of the level where the learner begins |
| The learner is new to the language | The first section of A1 |
| A learner with no place yet goes on from the first page of a section | That section |
| The learner presses "Move my place here" in a section | That section, whether it is earlier or later |
| The learner passes the test of the section at the place | The next section |

Moving the place earlier removes the checks after it. It deletes nothing. Answers, scores, conversations, and reviews are all kept.

Any written section can be opened from the contents, wherever the place is, and everything in it works. Opening one does not move the place, and neither does passing its test. This lets a teacher or a curious learner look around freely.

Only the section at the place adds to the reviews. What is already in the reviews stays there when the place moves, because it can still be forgotten. Anything before the place counts as known when the app decides whether an item is ready to be taught, so a learner who begins at B1 is not left waiting for items from A1. Skipped items are not themselves added to the reviews.

A learner who has begun too far ahead fails the test and does not advance. The app says nothing about it beyond the usual result. The contents are always open, and an earlier section is two clicks away.

This replaces an earlier measure of progress, which counted the items the learner would remember for 30 days. The bar can now go down, but only when the learner moves back on purpose.

### Parameters shared across languages

The fitted scheduler weights, target retention, grading strictness, test pass mark, response-time baseline, and tagged error tendencies carry from one language to the next as starting values. Sensory learning styles are not modeled; the evidence does not support them (Pashler and colleagues, 2008).

## Language packs

A language pack is a folder of plain files that the engine reads. Adding a language means adding a folder, never changing code, which is also how outside contributors add languages.

| In the pack | Holds |
| --- | --- |
| Pack description | Name, script, level boundaries, default paper color, language of explanation (English in the first release) |
| Items | Every item by type, with frequency rank, level, and prerequisites |
| Sections | The ordered sections: grammar topic, items released, readings, conversation scenario, test |
| Readings and audio | Each text and recording with its source and license |
| Art | Each image with its caption, source, and license |
| Voices | Personas, accent regions, and the voice used for each |

### Spanish

The list below is Reggie's own repair list. It shows what placement might return for one learner at C1. It does not set the focus of the Spanish course, which has the same structure and approach as every other course.

The Spanish course is written from the start of A1, like every other course, so that a learner who knows nothing can begin it. Reggie's own placement puts him at C1. The sections he places out of stay open for reference and are marked with a check in the contents.

Placement decides the exact repair list. From Reggie's own account it will include:

- Object pronouns: direct versus indirect (lo and la versus le), doubled pronouns (se lo), and placement with infinitives and commands.
- The subjunctive: present and imperfect forms, the triggers, sequence of tenses, and si clauses. The future subjunctive proper (hablare) survives only in legal text and proverbs, so it is taught for recognition. The live gap is more likely the subjunctive with future meaning (cuando llegues), which placement will confirm.
- Conversational routines: greetings, leave-takings, phone calls, interrupting, hedging, small talk, apologies. Each is a scenario rehearsed until automatic, in Mexican usage.
- Long-tail vocabulary: frequency ranks 5,000 to 20,000, taught on picture plates grouped by field (the body and injuries, water and weather, kitchen, tools, verbs of motion).
- Academic vocabulary: abstract nouns, connectors, and reporting verbs, met in essays and journalism.

Spanish sections use the C1 time split. Listening runs 80% Latin American and 20% Spain, with each speaker's origin labeled.

### German: restart at the introduction

Placement credits the vocabulary Reggie already recognizes, so those items skip instruction, but sounds, gender, and grammar start from the beginning. Every noun is one item with its article and plural, and gender is tested on every production.

1. Sounds and spelling: ü, ö, ä, the two ch sounds, r, z, w and v, final devoicing, stress.
2. Nouns with gender and plural; articles; the nominative.
3. Present tense of regular verbs; sein and haben; pronouns.
4. Word order: verb in second position; questions.
5. The accusative; kein; accusative prepositions.
6. Stem-changing verbs; modal verbs; the sentence bracket.
7. Separable verbs; the imperative.
8. The dative; indirect objects; dative prepositions.
9. Two-way prepositions.
10. The perfect tense with haben and sein.
11. Possessives; adjective endings after the definite article.
12. Subordinate clauses with weil, dass, and wenn; verb-final order.

German has three standard varieties: those of Germany, Austria, and Switzerland. The learner picks one as the speaking model (Germany by default), and listening uses four to six speakers of it. Listening in the other two unlocks at B1. The Swiss German dialects, which differ from Swiss Standard German far more than the three standards differ from each other, are not offered. Whether the voice service has convincing Austrian and Swiss voices is checked with the Spanish accents in the third milestone; a variety without them is withdrawn. Graded readings retell Grimm tales; the authentic channel draws on proverbs, Struwwelpeter (1845), Max und Moritz (1865), and short poems.

### Russian: dormant

The tile sits on the landing page at zero. The pack is a stub until Reggie activates it, at which point the introduction covers printed and handwritten Cyrillic, stress and vowel reduction, and hard versus soft consonants.

### Mandarin: reserved, not built

The data model reserves a character item type with component prerequisites, a tone item type, a spoken track that can run ahead of the written one, and a word segmenter for the coverage calculation. No Mandarin content is part of this build.

## Content and art sourcing

Only public-domain or openly licensed material ships in the repository. Anything in copyright is linked and opened on the user's own machine, never redistributed. License status is confirmed item by item during the build; this is a working rule, not legal advice.

| Need | Source | Ships in the repository |
| --- | --- | --- |
| Word frequency | Open frequency lists built from subtitles and web text | Yes |
| Gender, plurals, conjugations | Wiktionary extracts (Creative Commons share-alike) | Yes, with attribution |
| Example sentences | Tatoeba, human-written and openly licensed | Yes, with attribution |
| Graded readings | Written for the pack by a language model to the coverage floor, including retellings of canonical stories | Yes |
| Canonical passages | Project Gutenberg, Wikisource, Internet Archive | Public-domain works only |
| Human-read audio | LibriVox recordings of public-domain books | Yes |
| Current journalism (El País, Der Spiegel) | Linked; opened in the app's reader with glosses when online | No |
| Culture and social conduct | [Defense Language Institute, Countries in Perspective (Mexico, Germany, Russia)](https://fieldsupport.dliflc.edu/downloads.aspx); [Peace Corps, Culture Matters](https://files.peacecorps.gov/documents/T0087_Culture-Matters.pdf) | Short quoted passages with citation |
| Video clips | YouTube links, found and time-stamped by a model that reads video; online only | Links only |
| Artwork | Internet Archive book scans, Wikimedia Commons, museum open-access collections | Public-domain works only |

Mexico, Germany, and Russia in Perspective are country studies with a chapter on society. The institute's Cultural Orientation series, which is closer to a conduct manual, was not listed for these three when checked. Culture Matters is a general cross-cultural workbook, not country-specific. Photographs inside government guides can carry their own credits, so text is quoted and images are not reused. Reddit posts are not openly licensed and stay out of the repository.

### Editorial vision

The content teaches the culture along with the language. A learner who finishes a course should know what an educated person in that culture knows, from its historical high points to the present day. This applies to readings, proverbs, conversations, listening, and the sentences in exercises.

| Share | What it is | Examples |
| --- | --- | --- |
| Most | Traditional and serious. The greatest writers, and the events, places, and works that everyone in the culture knows | Cervantes and Borges in Spanish; the fall of the Berlin Wall in German; the language of the Stalin years in Russian |
| At least a quarter | The twenty-first century. This share overlaps the other two | Emails, text messages, and everyday arrangements; the language of Russian politics under Putin |
| About 15% | Long-tail. Unexpected, funny, and not found in standard textbooks | See below |

Emails and text messages are part of every course, because people write them every day. They are taught as forms, with their openings, closings, abbreviations, and levels of formality.

The long tail gives a course its flavor. These examples set the tone and are not a list to work through:

- Plotting a bank robbery with an accomplice.
- Negotiating with an incompetent blackmailer.
- A text exchange on Zinder, a dating app, with someone who teases you and asks about yourself.
- Explaining why you want to live long to a man who is 108 and extremely bored.
- A naturalist describing the place in Mexico where the monarch butterflies come down each year, and what the people who live there say about them.
- Famous UFO sightings, and haunted houses and gravestones that tourists visit.
- Fidel Castro asking you to justify your lack of motivation.
- The joke that Bielefeld does not exist.
- The ghost of Konrad Adenauer boasting of his legislation and begging for your approval.

A long-tail scene is played straight and does its work. It calls for the section's grammar and vocabulary as any other scene does, it is anchored in the culture wherever it can be, and the learner never has to find it funny in order to complete it.

Limits:

- Nothing is overtly sexual, partisan, or occult. A flirtation stays light. A ghost is a comic or literary figure.
- Politics is treated as history, as language, and as satire. The course takes no side in a current contest.
- A crime in a comic scene is a plot, and gives no instruction that would be useful in committing one.
- Facts are real and carry a source. Folklore is the actual folklore of a named people or place.
- Invented scenes are plainly invented. No invented words are presented as a real quotation.
- A figure from the past may be played in conversation. A living person may be discussed and is not played. No voice imitates a real person's.
- A writer still in copyright is discussed, and linked where the text is online. Borges, who died in 1986, is one. The text is not copied in.

The shares are counted over a level and not within each section. When the packs are written, each reading, conversation, and listening piece records its period and whether it is long-tail, so that a test can report the shares.

### Readings by level

| Level | Graded channel | Authentic channel |
| --- | --- | --- |
| A1 and A2 | Retellings of famous children's stories | Proverbs, rhymes, single lines of famous poems, glossed and learned by heart |
| B1 and B2 | Graded culture and history pieces | Children's classics in the original, short stories, passages from out-of-copyright textbooks |
| C1 | Off by default | Essays, literature, linked journalism. Model-written text only when nothing of the right length exists |

Conversation scenarios and listening use contemporary speech (interviews, film dialogue, broadcasts) at every level, because literary register is the wrong model for speaking.

### Artwork

No image ships without Reggie's approval. For each section Claude proposes five candidates from named sources and Reggie picks one. Every image has a record: first caption line (what it is), second caption line (book or collection), maker, year, source address, and the basis for its public-domain status.

| Language | Starting sources |
| --- | --- |
| Spanish | Gustave Doré's Don Quixote illustrations (1863); the Ibarra Quixote of 1780; Goya's Caprichos (1799) |
| German | Ludwig Richter's woodcuts; Wilhelm Busch's drawings; Dürer's prints |
| Russian | Ivan Bilibin's fairy-tale illustrations, public-domain status to confirm |

## Voice, conversation, and feedback

Conversation is turn-based voice: the learner holds a key to speak, the partner answers aloud in character, and every correction waits for the debrief.

### One conversation

1. The scheduler picks the items due for spontaneous production and writes a scenario brief: a role, a setting, and goals that cannot be met without those items.
2. The learner holds a key and speaks. The audio is saved locally.
3. A speech-to-text service transcribes the turn.
4. A language model replies in persona, inside the learner's known vocabulary, and never corrects.
5. A text-to-speech service speaks the reply in the persona's voice while the character animates.
6. When the learner ends the conversation, the debrief opens.

### Debrief

- The full transcript, with each error tagged as grammar, word choice, pronunciation, or register, and the corrected sentence beside it.
- Pronunciation scored sound by sound by a dedicated assessment service, with the learner's own recording playable next to the model.
- Which target items were used unprompted and which were avoided. Unprompted use is what raises spontaneous-production stability.
- Every error becomes a review item. Repeats raise the matching error-tendency tag.
- A closing drill: the learner says each corrected sentence aloud.

### When feedback arrives

| Activity | Feedback |
| --- | --- |
| Grammar exercise or review | Immediately |
| Pronunciation drill | Immediately, per sound |
| Conversation | After it ends |
| Section test | After submission, against the rubric |

### Grading open answers

A language model grades each open answer against a rubric and returns a verdict, error tags, and a corrected version. The learner can dispute any grade, and disputes are kept. Before a language's grading is trusted, it is checked against 50 hand-verified answers; reliability is likely lower for Russian than for Spanish.

### Voices and accents

- Each language's settings hold an accent mix as weights (Spanish: 80 Latin American, 20 Spain), a speaking model (Spanish: Mexican; German: the standard of Germany, Austria, or Switzerland), and a level at which listening in the other varieties unlocks (German: B1).
- Several speakers of the chosen standard are used from the first day, since variety of voices trains the ear without confusing the learner's own accent.
- A persona shows where the accent is from. A recording does so only where speakers from different countries are heard together.
- Audio for readings, example sentences, and drills is generated once with the user's own key and cached, so it plays offline afterward.

Whether the chosen voice service offers convincing Mexican, Colombian, Rioplatense, and Castilian voices is checked in the second milestone. [Microsoft's pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment) covers Spanish and German; Russian coverage is checked when Russian is activated.

## Data model and storage

All learner data lives in one local SQLite database file and a plain-file export, both documented, so a successor program or a third party can read everything. Course content is separate: it stays in the language packs as plain files.

| Table | One row per | Holds |
| --- | --- | --- |
| Profile | User | Name, language of explanation, creation date |
| Learner parameters | Shared parameter | Scheduler weights, grading strictness, pass mark, response-time baseline, error-tendency tags |
| Enrollment | Language the user has added | The learner's place, active or dormant, accent mix, speaking model, daily minutes, intensity, paper color |
| Item state | Item and skill | Stability, difficulty, last review, due date, lapses |
| Review log | Review | Time, item, skill, prompt, answer, grade, response time |
| Section progress | Section | Parts completed, test score |
| Placement | Placement test | Every answer, the graded writing, the level and feedback for each skill |
| Attempt | Open or test answer | Prompt, answer, recording, grade, rubric scores, corrected version, dispute flag |
| Conversation | Conversation | Scenario, persona, start, end, cost |
| Turn | Conversation turn | Speaker, text, recording |
| Error | Logged error | Type, tag, the passage it occurred in, correction, link back to the section |
| Spend log | Service call | Service, units used, cost |

### Export and backup

- One button writes everything to open formats: the tables as JSON, the recordings as audio files, and a description of every field. Review history uses the scheduler's standard fields, so other spaced-repetition tools can import it.
- After every session the app writes a snapshot to a backup folder the user chooses, typically a cloud-synced folder. If the laptop is offline, the sync client uploads the snapshot when the connection returns.
- The live database never sits in the synced folder, because sync clients can corrupt a database that is open.
- Service keys are stored on the user's machine only. They are never exported, backed up, or committed.

### Offline

| Works offline | Needs a connection |
| --- | --- |
| Reviews, grammar pages, new items, readings, cached audio, dictation, finished parts, fixed-answer exercises | Conversation, pronunciation scoring, grading of open answers, linked journalism and video, first-time audio generation |

Open answers written offline are queued and graded when the connection returns.

## Architecture and running cost

The app is a local desktop program distributed the way [LearnHarness](https://explainx.ai/blog/learnharness-open-source-agent-harness-for-learning-knowledge-graph-2026) is: download it from GitHub, add your own service keys, pay the providers directly, and watch a live cost meter. Nothing runs on a server the project operates.

### Stack

- TypeScript throughout; a React interface inside an Electron desktop shell, chosen for dependable microphone access and file storage.
- SQLite for learner data; the open-source FSRS library for scheduling.
- Language packs, fonts, and artwork as plain files in the repository.
- Runs from source with two commands; installers come in the last milestone.

### Services

Each outside service sits behind an interface, so any provider can be swapped without touching the course. Prices were read from third-party trackers in November 2026 and need rechecking at build time.

| Role | Default | Price |
| --- | --- | --- |
| Language model | Claude | By usage; not yet measured for this app |
| Text-to-speech | [ElevenLabs](https://cosupport.ai/articles/elevenlabs-pricing), fast model | $0.04 per 1,000 characters, about one minute of speech |
| Speech-to-text | ElevenLabs Scribe, real-time | $0.22 per hour of audio |
| Pronunciation scoring | [Lingolix](https://lingolix.com/en/pricing), with Azure Speech as the alternative | 15 minutes a month free, then €5 a month for 180 minutes (read December 15, 2026). Azure is about $1.30 per hour of audio |

ElevenLabs' packaged voice agents cost [$0.08 a minute plus the language model](https://www.stork.ai/blog/elevenlabs-agents-pricing-2026). Assembling the same conversation from the parts above costs well under half that, which is why the app uses turn-based voice.

### Cost of a conversation minute

```latex
C = a\,\rho\,q_{t} + (1 - a)\,(q_{s} + q_{p}) + q_{m}
```

C is the cost of one minute of conversation. a is the share of the minute the partner speaks (0.4). rho is characters per minute of speech (about 1,000). q\_t is the text-to-speech price per character ($0.00004). q\_s is the speech-to-text price per minute of learner audio ($0.0037). q\_p is the pronunciation-scoring price per minute of learner audio ($0.022). q\_m is the language-model cost per minute, not yet measured. Before the language model, C is about $0.031.

| A 60-minute day at | Voice cost per day | Voice cost over a 30-day month |
| --- | --- | --- |
| A1 and A2 (8 minutes conversation, 5 retelling) | $0.38 | $11 |
| C1 (15 minutes conversation, 10 retelling) | $0.73 | $22 |

Generating a section's cached audio once costs about $0.24. A month at A1 or A2 leaves about $14 of the $25 for the language model; a month at C1 leaves about $3 and will likely exceed the cap. School-year months cost under $1. The spend meter enforces the cap: when the month's total reaches it, conversation switches to typed turns until the user raises it.

### Licensing

Language packs carry a share-alike Creative Commons license, which the Wiktionary data requires. The code license lets anyone fork and adapt, requires credit to Reggie as the originator, and bars profit from the work or any variant of it; which license is settled: PolyForm Noncommercial 1.0.0, with a required notice naming Reggie as originator that every copy and variant must keep. Its terms disclaim warranty and liability.

A noncommercial license makes the project source-available, which is not open source in the strict sense, and some directories will not list it as such. The language packs' share-alike license still permits commercial use of the packs themselves.

## Build plan

Nine milestones, each ending in something Reggie can open and judge. The look comes first, because it is the cheapest thing to get wrong late.

| Milestone | Delivers | Done when |
| --- | --- | --- |
| 1. Shell and page | Repository, setup flow, landing tiles, the section page with the full type hierarchy, one header image with its hover caption, a font specimen page | Reggie approves the look of one static German section |
| 2. Engine | Data model, scheduler, review session, maintenance review, export, backup | A simulated 60 days of reviews produces the expected intervals, and an export restores into a fresh install |
| 3. Services | The four service interfaces, key entry, spend meter, cached audio, grading of open answers | Model grades agree with hand grades on at least 45 of 50 answers per language, and the accent voices pass by ear |
| 4. Conversation | Push-to-talk conversation, persona and animated character, debrief, errors marked on the finished part | A 10-minute Spanish conversation yields a debrief Reggie judges accurate, at the estimated cost |
| 5. Placement | The placement test for Spanish and German, with its feedback; the two other ways in; the learner's place, with "Move my place here" in every written section; a line for the test in Settings | Reggie has taken both tests and agrees with where each one puts him, and has moved his place back and forth with nothing lost |
| 6. A start at every level | One complete unit at each of the five levels, in Spanish and German, with artwork | Reggie has finished a section at the level where he was placed in each language |
| 7. Release | Installers, a read-me, a guide to writing language packs, the first Russian sections, stubs, and placement tests for the other seven languages | A second person installs it, adds keys, and reaches the landing page unaided |
| 8. The whole courses | The remaining units of Spanish and German, a level at a time | Each level is approved as it is finished |
| 9. Any language | Adding a language that is not offered, from the language menu and the first run | A course in a tenth language opens, plays, and grades, and a speaker of it judges the first unit sound |

Every milestone carries automated tests that run with no network and no service keys.

### Trial invitations

Most people have never made a service key, so the first invitations let a person try the app without one. Nothing is put in the app or the repository, since anything there can be read by anyone.

- Reggie makes a separate set of keys for the trial, with a spending cap at each provider that allows one.
- He sends each person a code privately. Entering it fills in all the keys.
- After three weeks the app says that the trial has ended, and explains in simple words what keys are and how to get them. Reggie then cancels the trial keys at the providers, which is what truly ends access.
- The learner's own work is kept, and carries on once they enter their own keys.

How each provider caps a key is checked before this is built. It needs no server.

### Adding a language

The engine has no code for any one language, so a new one is a new folder of files. A learner names a language, and Claude writes the pack with the learner's own key: the course in outline first, then one section at a time as the learner reaches it, so that little is spent on a course that is abandoned.

- The finished Spanish and German units serve as models, and every file is checked as the shipped packs are.
- Before starting, the app says which services support the language. Some languages have no good voice or no pronunciation scoring.
- Languages written without spaces between words, or from right to left, need work in the engine first.
- The app marks such a course as experimental, because a beginner cannot tell when a lesson is wrong.

## Example projects to react to

Six open-source projects cover the ground between them; none attempts the typography or artwork this app is built around. Reactions to them will revise this spec before the first milestone.

| Project | Look at | Read in full |
| --- | --- | --- |
| [OpenLingo](https://github.com/pretzelai/openlingo), with a live version at openlingo.dev | The chat tutor, nine exercise types, and a reading mode that rewrites web articles to the learner's level | Yes |
| [LingoLearn](https://github.com/willuhmjs/lingolearn) | German, Spanish, and French with the same scheduler proposed here; it corrects every message mid-conversation, the approach this spec rejects; it also uses streaks and points | Yes |
| [LearnHarness](https://github.com/amosblomqvist/learnharness) | Not a language app. The model for distribution: installers, own keys, cost meter, local plain files | Summary only |
| [Koe](https://github.com/JesseRWeigel/koe) | A graded reader beside the scheduler, and a component-based system for Japanese characters, close to the Mandarin design here | Description only |
| [SprachAnker](https://github.com/kafeg/sprachanker) | Imports existing human-made German courses instead of generating lessons, and records every answer for comparison | Description only |
| [FreeLingo](https://github.com/arqo123/freelingo), hosted at freelingo.app | Level-based study plans, voice conversation, end-of-level tests | Description only |

The Koe and SprachAnker pages could not be opened because of a limit in the fetching service, so those rows rest on their repository descriptions.

For each, the useful reactions are: what the lesson page feels like, how much is on screen, how a mistake is shown, and how you get back to earlier material.

## Open questions

- [ ] Code license settled: PolyForm Noncommercial 1.0.0
- [ ] Project name settled: Jeronimo, after St Jerome
- [ ] Who draws the conversation characters
- [ ] Screen model settled: one part per screen
- [ ] Installer order settled: Mac first, then Windows, which is required for the app's second user
- [ ] Pack audio settled: language packs may ship generated audio. Spanish and German assets are prepared in advance, as many as possible, up to $100
- [x] Measured cost. A conversation costs about $0.04 a minute in all, with Azure voices and Claude (a 7-minute rehearsal, December 15, 2026). Grading costs about $0.003 an answer
- [ ] Russian coverage in pronunciation scoring, and whether Bilibin's illustrations, settled as the Russian art, ship in the repository or are linked

## Icebox

Ideas set aside until after the first working release.

- A thinner line on each tile's progress bar showing current retention, beside the learner's place.
- Learner goals chosen at setup, such as passing a European proficiency exam or becoming conversational, which would then steer the direction of the course.

## Sources

- [ElevenLabs pricing, CoSupport, November 17, 2026](https://cosupport.ai/articles/elevenlabs-pricing)
- [ElevenLabs Agents pricing, Stork.ai, prices read November 10, 2026](https://www.stork.ai/blog/elevenlabs-agents-pricing-2026)
- [Pronunciation assessment pricing, Microsoft Q&A, November 2025](https://learn.microsoft.com/en-us/answers/questions/5608069/pricing-and-usage-of-pronunciation-assessment-feat)
- [Defense Language Institute downloads](https://fieldsupport.dliflc.edu/downloads.aspx)
- [LearnHarness overview, explainx.ai, October 25, 2026](https://explainx.ai/blog/learnharness-open-source-agent-harness-for-learning-knowledge-graph-2026)
- [OpenLingo repository](https://github.com/pretzelai/openlingo) and [LingoLearn repository](https://github.com/willuhmjs/lingolearn)
- Research named in the text, cited from memory and not re-read for this document: Nation's four strands; Norris and Ortega (2000) on explicit instruction; Pashler and colleagues (2008) on learning styles; Wang and colleagues (1999) on tone training; US Foreign Service Institute hour estimates
