# Jeronimo courses

How a course is built, what it is about, and how a lesson is written. Read this before writing or changing any content in `packs/`. The format of the files is in `packs/README.md`.

## The rules in brief

The detail and examples are below, under "Editorial vision". These rules cover readings, proverbs, conversations, listening, vocabulary examples, and exercises.

- The app is for any intelligent adult. No course is shaped around Reggie's own gaps. Every course has the same structure and approach, so that a learner placed anywhere in any language has a comparable experience. The sequence of a course is fixed, for the reasons given below.
- The content teaches the culture along with the language, from its historical high points to the present day.
- Most of it is traditional and serious: the greatest writers, and the events, places, and works that educated people in that culture know.
- At least a quarter of it belongs to the twenty-first century. Everyday written forms, such as emails and text messages, carry much of this share and are part of every course.
- About 15% is long-tail: unexpected, funny, and not found in standard textbooks. It is still anchored in the language's own culture wherever it can be, and it still calls for the lesson's grammar and vocabulary.
- Nothing is overtly sexual, partisan, or occult. Politics and dictators are fair subjects as history and as satire. A course does not campaign.
- From B1 the course teaches the vulgar words a learner needs in order to follow ordinary speech. It uses them sparingly, and leaves out the strongest.
- Facts are real and can be checked. Folklore is the actual folklore of a named people or place, with its source. Invented scenes are plainly invented, and no invented words are presented as a real quotation.
- A figure from the past may be played in conversation. A living person may be discussed and is not played.
- Sensitive material is not avoided. It is approached sensitively, and the course does not dwell on atrocities. See "Hard subjects, hostility, and jokes about real people".
- A writer still in copyright, such as Borges, is discussed, and linked where the text is online. The text itself is not copied in.

## Writing a lesson

A lesson is one grammar topic, about five hours of work. Lessons make up units, and units make up levels. In the pack files and the code a lesson is called a `section`: the folder is `sections/`, an author writes `section.json`, and an item names its `section`.

The model is `packs/es/sections/imperfect-subjunctive.json`, which Reggie approved on December 17, 2026. A new lesson matches its structure, size, and tone.

- Every lesson of every language is about the same size. A harder language has more units in a level, and its lessons are no larger. The norms are in `tools/briefs/author.md`, under "The size of a lesson", and `tests/shape.test.ts` holds every lesson within 20% of them. The lessons that do not yet keep them are listed in that test.
- A lesson has about 40 vocabulary entries at B2 and above, and 24 to 30 below, on pages of at most 12 under a heading each.
- Grammar is three or four rules with full tables, then a page of fixed exercises and a page of open ones.
- An exercise asks the learner to write only words that an earlier page has taught. A sentence to be read may hold a few new words, as long as each one has a gloss on hover. A gloss never gives an answer away: a prompt in a test shows none, a prompt in English shows none, and an exercise where a gloss would state the answer is marked to show none. No exercise asks for the gender or the form of a word that has not been taught.
- An exercise is marked fixed only when the listed answers are the only right ones. Where the order of the words is free, or a word may be left out, every right version is listed, or the exercise is left open for grading. A gap can be answered with the missing words or with the whole sentence.
- A level changes to the language only the text that `docs/course.md` lists for it under "The language of the course text". At A2 that is the short instructions that are repeated often. An instruction that names a tense or a part of speech stays in English until the level that teaches those names in the language.
- A dictation uses as few words as it can that the learner has never seen written. Such a word is allowed where its spelling follows from its sound by the rules taught so far, and its meaning is plain from the recording.
- A conversation, a retelling, and a composition ask only for forms that have been taught. The partner keeps to those forms as well, and to the numbers that have been taught. Where the partner needs a phrase that was not taught, the scenario gives it to the learner with its meaning.
- An explanation says "always" or "never" only where that is true of every case. Where a rule has exceptions, it says "almost always" or "usually", or it names the cases it covers. A rule that says "usually" also names its common exception, where an exercise depends on that exception.
- A reading tells its story plainly and boldly. It is there to be enjoyed, and it is a lesson in a language, so it does not stop to weigh one source against another, to say how a thing was measured, or to decline to answer. Where sources differ, the writer looks for the fact, and failing that tells the version most often told. Nothing believed false is stated. A story stays a story. A tale that is told as a tale, such as a bear who carried crates of shells or an inventor who dipped his pen in tin, is told whole and without hedging, even where historians doubt it. Only where a sentence reads as history reported, and its source is thin, may it carry a short qualifier, such as "some say that", "true or not, the standard line is that", or "at least one source has it as fact that".
- The line under a reading is one short credit, such as "Written for this course, based on the Wikipedia article Hauptmann von Köpenick." The name of the article or the work is a link. Remarks, page numbers, and notes on wording are kept in the reading's `provenance`, which is not shown.
- In English course text, a phrase in the language is cited as *phrase*, and its meaning as _meaning_. Quotation marks of the language are used only inside text in the language.
- The graded reading rests on real events, checked, with the source named under it. The authentic passage is copied exactly from a public-domain edition that was opened, never from memory.
- The conversation is followed by a retelling, told in three minutes and then in one.
- From B1, the vocabulary of a lesson ends with four to six words of conversation: fillers, interjections, and stock replies, such as _pues_, _o sea_, _órale_, and _¿a poco?_ in Mexican Spanish. Each is defined by what it does, since none is literal, and each has an example. They are items like any other, the partner uses them, and the feedback says which the learner used. They belong to the accent the learner chose.
- A learner is welcomed in the lesson they begin at, wherever placement puts them. The welcome stands over that lesson's first list of words. It greets the learner by name in the language, and its words are the app's own, the same in every course. A pack gives only the greeting and where its art is from, under `welcome` in `pack.json`. The last paragraph, which says that vocabulary comes first, is shown only in the first lesson of a course. No lesson file holds a welcome.
- The title of a reading or a listening piece shows its glosses on hover, as the text does, except in a test. A title uses words the learner knows, or words that have a gloss.
- The first line of a caption has at most 89 characters, so that it keeps to one line under its picture.
- The last page of the test holds its result and nothing else.
- Every answer listed is flawless, and the natural variants are listed too, because an unlisted right answer costs a call to a model.
- A recording is read by a voice of either sex, so its speaker never says which they are.
- A new lesson is marked `draft` in the course until Reggie has approved it, and its artwork is marked unapproved until he has chosen it.
- Lessons can be written in parallel by several authors, each in a folder of their own, and merged afterward. Every one is proofread before it is merged.
- Before a new unit is shown to Reggie, a fresh reader plays a learner through it page by page and reports where a learner is stuck, misled, or marked wrong unfairly. The faults are fixed first. The `audit-course` skill describes how.

## How a course is built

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

### Levels, units, and lessons

A course is divided three ways, as a textbook series is. The level says how far the learner has come. The unit and the lesson say what is being studied now.

| Division | What it is | Size |
| --- | --- | --- |
| Level | One of the five levels A1, A2, B1, B2, and C1. These are the levels on the tile's progress bar | Several months of daily study |
| Unit | A run of about five lessons on related grammar, closed by a review test | About 25 hours, so about a month at 60 minutes a day |
| Lesson | One grammar topic, described below | About 5 hours, so 5 days at 60 minutes |

The size of a unit is fixed, and so is what a learner can do at the end of each level. The number of units in a level is not fixed. It depends on the language, and is set when the level is outlined. German needs more units at A1 and A2 than Spanish does, because its genders, cases, and word order come early. Spanish needs more at B1 and B2, where its verbs are hardest. A language that is harder for English speakers, such as Arabic, has more units at every level. The figures below are a starting estimate from vocabulary alone. The units of Spanish and German are listed in `docs/outlines/sequence.md`.

| Level | New items | Lessons | Units | Test at the end of the level |
| --- | --- | --- | --- | --- |
| A1 | 1,000 | 25 | 5 | Dictation and a 10-minute conversation on prepared topics |
| A2 | 1,000 | 25 | 5 | 15-minute conversation on prepared topics |
| B1 | 1,500 | 38 | 8 | 20-minute unprepared conversation |
| B2 | 1,500 | 38 | 8 | 30-minute unprepared conversation |
| C1 | 3,000 | 75 | 15 | Oral exam against C1 descriptors |

The method changes with the level. In A1 and A2 the 2,000 most frequent word families and all core morphology are taught outright with paradigm tables. In B1 and B2 the course reaches 5,000 families and complex syntax, and authentic text becomes the default. C1 is error-driven repair, long-tail and academic vocabulary, register, and speed.

Every course teaches the slang of the variety the learner has chosen. A learner of Mexican Spanish must know what *qué padre*, *chido*, *órale*, *dale*, and *naco* mean. The commonest of these words come in the conversations and listening pieces of B2, a few at a time, and C1 has at least one unit on colloquial speech and slang. Slang is taught briefly and for understanding first: what a word means, who says it to whom, and how strong it is. It is not dwelt on, and a learner is never required to use a word that is rude.

Each course opens with an introduction to sounds and spelling, which is the first unit of A1. It trains the sound contrasts with many voices and teaches the script, about 300 words, and survival chunks. It takes about 20 hours and ends with a dictation of simple sentences at 90%. It is a unit like any other, and is not a level of its own.

### Lesson

A lesson is the unit of the course: one grammar topic, about 40 new items, two readings, one listening piece, one conversation scenario, and one test. It is about 5 hours of work, so 5 days at 60 minutes.

1. Header art.
2. New items. Each is met in a sentence. The words come before the grammar, so that the exercises on the grammar can use them.
3. Grammar. The rule is stated outright with full paradigm tables, then drilled with open-ended exercises: translate into the language, transform sentences, write paradigms from memory. The lesson's items enter the review queue once both parts have been read.
4. Reading. One graded text, then one short authentic passage with marginal glosses, which can be set to learn by heart.
5. Listening. The audio of a reading, followed by dictation.
6. Speaking. A conversation scenario built to force the lesson's items, then a retelling of the same story twice, in 3 minutes and in 1. The retelling is recorded for the learner to hear, and is not corrected, sent, or kept.
7. Debrief. The transcript with errors tagged; every error becomes a review item.
8. Test. Translation both ways, dictation, a short composition, and spoken answers, graded against a rubric. The pass mark is 85%, and failed items return to the queue.

Graded texts are held to a coverage floor.

```latex
c = \frac{k}{n} \ge 0.95
```

c is coverage. n is the number of running words in the text. k is how many of those are items the learner currently recalls with probability 0.9 or better.

### The review test of a unit

A unit closes with a review test, which stands as the last line of the unit in the contents. It is a test and nothing else: it has no plate, no grammar, and no new words. It draws on every lesson of the unit, and it is taken, graded, and taken again like the test of a lesson. Passing it moves the learner on to the next unit.

- It is passed at the learner's own threshold. A test may ask for more, and never for less. The test of the German unit on sounds asks for 90%.
- It may hold a dictation, whose sentences count like any other answer.
- It may hold sentences to read aloud. These are practice. They are judged on the spot and do not count toward the result.
- It is not counted among the lessons of its unit. The left menu calls it "Review test".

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

Every learner takes the same test, about 15 minutes long. Each part begins one level below the first whose words the learner does not know, goes down if that is too high, and then goes up. One sentence is translated at each level, and the conversation lasts about two minutes. It covers four skills.

| Skill | Minutes | What the learner does |
| --- | --- | --- |
| Reading | 5 | Marks which words are known, from samples of the frequency bands with invented words mixed in, then answers questions on short passages that grow harder |
| Listening | 5 | Answers questions on recordings that grow harder, and writes down sentences |
| Writing | 4 | Translates sentences that grow harder, and writes one short message |
| Speaking | 6 | Repeats sentences of growing difficulty, none longer than about 18 syllables, each played up to twice, then holds a conversation of about three minutes |

Each part begins easy and stops once two levels in a row are missed or a task is left blank, so a beginner is finished sooner. The first page offers two other ways in, as quiet links under the button that begins the test. "I am new to this language" begins at A1. "Choose where to begin" opens the contents of the course.

Each skill gets a level from A1 to C1 and a few sentences of feedback that say what is sound and what to work on. The level is the one to study next, which is the first whose tasks the learner cannot yet do. A level counts as known when 70% of its tasks are right, and one level missed between two that are known is taken for a slip. In writing and speaking, the translated and repeated sentences give one level and the language model gives another to the message and the conversation, and the two are averaged. These levels appear at the end of the test and afterward on the Scores page.

The learner begins at the first unit of the level of the weakest skill, but never more than one level below the next weakest. For example, a learner at C1 in reading and B2 in listening and writing, but A2 in speaking, begins at B1. The weakest skill decides because every lesson calls on all four. The limit is there because a learner with one weak skill would be bored by a course far below the others.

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

Settings holds one choice, "Language of the course text". It offers the gradual change, which is the default, or English throughout. There is no control for this on the pages of a lesson. Glosses on hover stay in English at every level. The pages outside a course stay in English.

The packs therefore carry both versions of this text wherever a level calls for it.

### Why the sequence is fixed

A learner cannot shift a course toward vocabulary, conversation, or any other part of it. Sliders that would do this were considered on December 15, 2026, and left out for now.

- The parts of a lesson depend on one another. The reading uses the lesson's vocabulary, the conversation calls for its grammar, and the test covers all of it. With less of one part, the others stop working.
- Placement means the same thing for everyone only if everyone at a level has covered the same ground.
- Learners tend to turn down the skill they are weakest in, which is the one that holds them back.
- The app already adapts to each learner in ways that rest on evidence. Placement sets the starting point, the scheduler spaces reviews by what is being forgotten, and every error in conversation becomes a review.

The choices that remain are the regional variant, the minutes a day, the strictness of grading, and the passing threshold. The question is worth reopening once the courses hold more practice than one learner needs. An emphasis could then choose among extra practice without touching the sequence.

### The learner's place

A learner has one place in each course: the lesson to study next. Everything the app shows about progress follows from it, so there is nothing else to keep in step.

- A lesson before the place carries a check, whether it was finished or skipped. A lesson after it carries none.
- The Continue button stands at the place.
- The bar on the tile is filled up to the place. A level is a fifth of the bar, and each of its lessons is an equal share of that fifth. The bar moves page by page through the lesson at the place.

Four things move the place.

| What happens | Where the place goes |
| --- | --- |
| The placement test is taken | The first lesson of the level where the learner begins |
| The learner is new to the language | The first lesson of A1 |
| A learner with no place yet goes on from the first page of a lesson | That lesson |
| The learner presses "Move my place here" in a lesson | That lesson, whether it is earlier or later |
| The learner passes the test of the lesson at the place | The next lesson |

Moving the place earlier removes the checks after it. It deletes nothing. Answers, scores, conversations, and reviews are all kept.

Any written lesson can be opened from the contents, wherever the place is, and everything in it works. Opening one does not move the place, and neither does passing its test. This lets a teacher or a curious learner look around freely.

Only the lesson at the place adds to the reviews. What is already in the reviews stays there when the place moves, because it can still be forgotten. Anything before the place counts as known when the app decides whether an item is ready to be taught, so a learner who begins at B1 is not left waiting for items from A1. Skipped items are not themselves added to the reviews.

A learner who has begun too far ahead fails the test and does not advance. The app says nothing about it beyond the usual result. The contents are always open, and an earlier lesson is two clicks away.

This replaces an earlier measure of progress, which counted the items the learner would remember for 30 days. The bar can now go down, but only when the learner moves back on purpose.

### Parameters shared across languages

The fitted scheduler weights, target retention, grading strictness, test pass mark, response-time baseline, and tagged error tendencies carry from one language to the next as starting values. Sensory learning styles are not modeled; the evidence does not support them (Pashler and colleagues, 2008).

## Editorial vision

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

A long-tail scene is played straight and does its work. It calls for the lesson's grammar and vocabulary as any other scene does, it is anchored in the culture wherever it can be, and the learner never has to find it funny in order to complete it.

Limits:

- Nothing is overtly sexual, partisan, or occult. A flirtation stays light.
- Vulgar words are taught from B1, because a learner cannot follow ordinary speech without them. In Mexico that means words such as _puta_ and _chingado_. The course does not go out of its way to swear, and it does not leave the words out.
- A vulgar word is met where a real speaker would use it. A speaker lets one slip and is sorry, as in "¡Mierda! No se lo debería haber dicho." Or a speaker reports a quarrel: someone was rude to him, he answered worse than he meant to, and now he feels guilty. The words are heard in what he reports, and the scene shows what they cost.
- A level that teaches vulgar words also sets them out in a table. The table says how strong each word is, who says it to whom, and where it gives offense, so that a learner knows when a word can be used and when it is only to be understood.
- The strongest words are left out, and so is any word that insults people for what they are.
- Politics is treated as history, as language, and as satire. The course takes no side in a current contest.
- Facts are real and carry a source. Folklore is the actual folklore of a named people or place.
- Invented scenes are plainly invented. No invented words are presented as a real quotation.
- A figure from the past may be played in conversation. A living person may be discussed and is not played. No voice imitates a real person's. The scenario says that it is a game, and the brief gives the partner no fact that a source does not give.
- A later lesson may tell again a subject that an earlier lesson told, at its own level. An outline does this on purpose and says so, and the two tellings agree on every fact.

### Hard subjects, hostility, and jokes about real people

Reggie set these rules on December 28, 2026, after the Polish course, where such passages were cut one by one after they were written. An author applies them while writing.

- **Do not avoid sensitive material. Approach it sensitively.** The course is not on a hair trigger. An author uses reasonable discretion.
- **Hostility is often fine.** A story hostile to a fictional people, such as the Lilliputians, is fine. A hostile tone toward the Nazis or the guards of the Gulag is fine. A text that criticizes some bandits who come from the east is fine.
- **Discretion is for contempt aimed at a real people for what they are.** This follows from the rule above on words that insult people for what they are. Where a passage worth reading has such lines, another page is chosen, or the lines are cut and the cut is marked, as the Polish course did.
- **Jokes about real people are welcome when they are commonly told and not terribly off-color.** A Russian course without Stalin jokes would be senseless, because the learner would lose all sense of Russian humor.
- **A joke about a living tyrant is allowed, within bounds.** Reggie's example is Putin, in his words "a mass-murderer and an evil man". With someone like him a joke is fine if it is not overtly mean-spirited. His own sayings, and the like from others, may be taught, as long as the context makes it clear that the course does not celebrate the man or endorse his views.
- **The course does not dwell on atrocities.** In Reggie's words, Jeronimo is "a joyous celebration of culture and patrimony", and dwelling on the low points of human history is not in keeping with its voice. The Katyn massacre, and events like it, can be mentioned in passing, because it is a turning point in Polish history. It is not the focal point of a reading.
- **No invented line is given to a living figure.** There are already so many real lines that are both innocuous and hilarious, and those are what a course uses.
- A writer still in copyright is discussed, and linked where the text is online. Borges, who died in 1986, is one. The text is not copied in.
- The Polish course is the exception, by Reggie's decisions of December 24, 2026. A work that is free in Poland, because its author died more than seventy years ago, may be quoted briefly, copied exactly, with a credit and a link, even where it is still protected in the United States. Julian Tuwim, Konstanty Ildefons Gałczyński, and Witold Pilecki's report of 1945 are the first cases. A writer still protected in Poland is discussed and linked.

The shares are counted over a level and not within each lesson. When the packs are written, each reading, conversation, and listening piece records its period and whether it is long-tail, so that a test can report the shares.

### Readings by level

| Level | Graded channel | Authentic channel |
| --- | --- | --- |
| A1 and A2 | Retellings of famous children's stories | Proverbs, rhymes, single lines of famous poems, glossed and learned by heart |
| B1 and B2 | Graded culture and history pieces | Children's classics in the original, short stories, passages from out-of-copyright textbooks |
| C1 | Off by default | Essays, literature, linked journalism. Model-written text only when nothing of the right length exists |

Conversation scenarios and listening use contemporary speech (interviews, film dialogue, broadcasts) at every level, because literary register is the wrong model for speaking.

### Artwork

A course shows the best art of its culture. The author of a lesson chooses its artwork by the standards below, and does not wait for anyone. The work is recorded with `"approved": false`, and it is shown in the app with the draft course it belongs to. Reggie approves artwork when he certifies a course, and a work he turns down is replaced then.

Every image has a record: first caption line (what it is, its maker, and its year, in at most 89 characters), second caption line (the collection or the book), maker, year, source address, and the basis for its public-domain status.

**Rights, for every image.**

- The work is in the public domain: its maker died before 1956, and it was made before 1931. The record says so in a sentence.
- It is human-made. No image is generated.
- There are no photographs of places, people, or things. A photograph of a painting is how a painting is shown, and it must be a faithful one.
- Where the rights in a work cannot be settled, the work may still be used, and its file is kept in the pack's `art/held/` folder, which is not committed. A work plainly still in copyright is linked and not copied.

**The plate that opens a lesson.**

- It is a painting in oils, in the academic or romantic manner: people and places painted as they look, with depth and finish, from about 1780 to 1930. It is not modernist, abstract, a poster, or a cartoon.
- A course keeps one look. A plate that would stand out from its neighbors is the wrong plate, however good it is.
- It answers the subject of the lesson, even by allusion or metaphor. A lesson on the past tense may open on a ruin.
- It is by a painter of the country or the region where one can be found. The look of the course comes before the painter's nationality.
- A horizontal work is preferred, because it fits the window.
- Nudity in the academic manner is acceptable. Nothing is lecherous, and nothing dwells on gore.
- The file is a JPEG, 1,600 to 1,920 pixels wide where the source allows. A plate under 1,200 pixels wide is named in the notes on what was not verified.
- The photograph is clean: no glare, no reflection, no frame, no gallery wall, no slant, and no color cast. The author looks at the file before accepting it, and takes another photograph or another work if it fails.
- No work appears twice in a course.
- An exception to the first rule is allowed where the subject of the lesson calls for it, such as an engraving by Dürer for a lesson on him. The author says so in the notes.

**The picture in line,** at the head of a reading or a list of words.

- It is a wood engraving, an etching, a lithograph, a pen drawing, or a folk print, in black and white, by a maker of the country.
- It shows what the reading or the list is about.
- It is trimmed to the edges of its ink with `tools/trim-picture.py`.
- None is better than a poor one. A lesson may have no picture in line.

**The tile of a language and the portraits of its partners** are chosen with Reggie, by the rules in `docs/design.md` and `tools/briefs/partner-portraits.md`. A contributor does not change them.

| Language | Starting sources |
| --- | --- |
| Spanish | Gustave Doré's Don Quixote illustrations (1863); the Ibarra Quixote of 1780; Goya's Caprichos (1799) |
| German | Ludwig Richter's woodcuts; Wilhelm Busch's drawings; Dürer's prints |
| Russian | Ivan Bilibin's fairy-tale illustrations, which are in the public domain. He died in 1942, and they were published between 1899 and 1910 |

### Draft and certified courses

A course may be written by anyone, with any assistant, as `CONTRIBUTING.md` describes. Reggie's review is not a gate on its use.

- **A draft** is a lesson that Reggie has not certified. It carries `"draft": true` in `pack.json`, and the app shows the word Draft beside its name. Its artwork carries `"approved": false`.
- **Everyone may use a draft.** A draft course is merged once the automated checks pass, and it is in the app from the next version that is published. The label tells the learner what it is.
- **Reggie certifies a course** when he has reviewed it: the language, the lessons against the rules of this document, and the artwork. The draft marks then come off and the art is approved. He may certify a level at a time.
- **He hears that work is ready through a pull request.** A contributor opens one when a level or a whole course is complete, and GitHub sends him word. He then decides whether and how to make the course official.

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
| Lesson test | After submission, against the rubric |

### Grading open answers

A language model grades each open answer against a rubric and returns a verdict, error tags, and a corrected version. The learner can dispute any grade, and disputes are kept. Before a language's grading is trusted, it is checked against 50 hand-verified answers; reliability is likely lower for Russian than for Spanish.

### Voices and accents

- Each language's settings hold an accent mix as weights (Spanish: 80 Latin American, 20 Spain), a speaking model (Spanish: Mexican; German: the standard of Germany, Austria, or Switzerland), and a level at which listening in the other varieties unlocks (German: B1).
- Several speakers of the chosen standard are used from the first day, since variety of voices trains the ear without confusing the learner's own accent.
- A persona shows where the accent is from. A recording does so only where speakers from different countries are heard together.
- Audio for readings, example sentences, and drills is generated once with the user's own key and cached, so it plays offline afterward.

Whether the chosen voice service offers convincing Mexican, Colombian, Rioplatense, and Castilian voices is checked in the second milestone. [Microsoft's pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment) covers Spanish and German; Russian coverage is checked when Russian is activated.
