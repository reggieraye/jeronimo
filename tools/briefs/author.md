<!-- The brief for the author of one lesson of any course. It is the same for every language, so that every course gives the same experience. What is particular to a language is in its supplement, `language-<name>.md`, and nothing about the size or the shape of a lesson may be changed there. The task message names the language, the level, the unit and its outline, the lesson and its id, the partner where the outline does not, and the author's folder. Replace <repo> with the repository's path before use. -->

# Brief for the author of one lesson of a course

You are writing one lesson (one lesson, about five hours of study) of a language course for English speakers, for a desktop language-learning app called Jeronimo. The repository is at <repo>. DO NOT edit anything inside the repository. Write your output only into your own folder, named in your task. Every course of the app has the same structure and the same amount of work in a lesson, whatever the language. A harder language has more units. Its lessons are no larger and no harder to get through.

Other agents are working at the same time. Keep every script, note, and download of yours in the folder your task names, or in a folder of your own beside it, and never in a shared temporary folder. Stop only programs that you started, by their process id.

## Read first, in this order
1. This brief, and then the supplement for your language, tools/briefs/language-<name>.md. The supplement names your model lesson, the variety of the language to teach, the partners, the sources for facts, and the points of the language that shape answers and recordings.
2. docs/course.md: "The rules in brief", "Writing a lesson" (every bullet), and "Editorial vision".
3. packs/README.md (the file format).
4. The outline of your unit, which your task names, in docs/outlines/. Read all of it. The part for your lesson says what it must contain: its grammar, its reading, its passage to learn by heart, its listening piece, its conversation, any written form, and the plate. Where it has a "Core", the Core fixes the grammar points and the words that you MUST teach, because the other authors of the unit work at the same time and rely on them. The cores of the EARLIER lessons of the unit are taught before yours, and you may use them. Do not teach a word from the core of another lesson.
5. Your model lesson IN FULL, which the supplement names. Yours has the same eight parts in the same order (art, items, grammar, reading, listening, speaking, debrief, test) and the same kinds of block on the same kinds of page.
6. By script, list every item of the pack's items.json (id, level, lesson, and the first production answer) and the keys of its glosses.json. Do not read them whole.

## What the learner knows
The outline says which grammar the earlier units taught. The words the learner knows are the items of lessons that come before yours in the course (pack.json gives the order), and the cores of the earlier lessons of your unit. Do not teach any of them again. Your text is built from them, from your own new vocabulary, and from the grammar of your lesson. Where a sentence to be WRITTEN would need a form that has not been taught, reword it. A sentence to be read may go a little beyond, with glosses.

## The size of a lesson
A test holds every lesson of every language within 20% of these numbers. Keep to them.

| Measure | Norm |
| --- | --- |
| Vocabulary entries | 28 through B1 (so 24 to 30), and 40 at B2 and C1 (36 to 44). On pages of at most 12, each under a heading |
| Rules of grammar | 4, or 5 where the topic needs it. Each has a table or examples or both |
| Prompts in the grammar exercises | 22 to 33 in all: three fixed exercises on one page, then one open exercise of seven sentences to translate into the language |
| Words in the graded reading | 120 to 180 at A1 and A2, 210 to 315 at B1, 305 to 455 at B2, in four or five short paragraphs |
| Sentences of dictation | 5, each a whole sentence of the listening text, which has three short paragraphs |
| Prompts in the test | 13 to 19: one fixed exercise, five sentences to translate into the language, four to translate into English, and one long composition |
| Pages | 16 to 22 |

## What to produce, in your folder
- `section.json`: the lesson, with the `id` given in your task.
- `items.json`: a JSON list of the NEW items, in the format of the pack's items.json. One for each vocabulary entry, and four to six items of type "construction" for the grammar. `level` is your level, and `section` is your id. No id may already exist in the pack, and no word taught there may be taught again. The production card of a word accepts every natural answer.
- `glosses.json`: an entry for every word form in your vocabulary headwords and examples, rule examples and tables, exercise prompts, graded reading, passage to learn by heart, listening text, and dictation that is not already a key in the pack's glosses.json. Keys are lowercase. Each entry has `gloss` and `lemma`. Build it by script from the word forms in your lesson, and gloss each form as it is used.
- `art.json` and one image: one record in the format of the pack's art/art.json for the plate, with `"approved": false`, and the image (JPEG, 1600 to 1920 pixels wide where the source allows) in `art/<your-art-id>.jpg`, with `file` set to that path. Start from the outline's idea. It is human-made, in the public domain (the maker died before 1956, and the work was made before 1931), by a maker of the country wherever possible, in academic or romantic oils, and not already in the pack. The photograph is clean: no glare, no reflection, no frame, no gallery wall, no slant, no color cast. LOOK at the image with the Read tool before you accept it, and choose another photograph or another work if it fails. The first line of a caption has at most 89 characters, because it is shown on one line.
- `picture.json` and one small image, where you find a good one: ONE picture in line. It is a wood engraving, etching, lithograph, pen drawing, or folk print by a maker of the country, in black and white, in the public domain, that shows what a list of words or a reading is about. Run `python3 <repo>/tools/trim-picture.py` on your copy, LOOK at it, and describe it in `picture.json` as { "block": "reading" or "items", "match": "<the title of the reading or the heading of the list, copied from your section.json; where it is a pair, its `target`>", "file": "<file name>", "record": { an art record, with "approved": false } }. Do not set `picture` in section.json yourself. None is better than a poor one. A second picture from the same file at the source needs a source address of its own, such as the same address with `#page=2`, or it is taken for the first and left out.
- `widen.tsv`, where the pack already has a gloss that misleads for the sense your lesson uses: one line for each, as the key, a tab, and the text to add to the gloss, for `python3 <repo>/tools/widen-glosses.py`. A text that begins with = replaces the gloss.
- `notes.md`: each fact in your graded reading with the source you opened and checked it against, the edition of the passage to learn by heart, and anything you could not verify.

## The language of the course text, by level
Your supplement gives the exact wording of the repeated instructions in your language.
- **A1.** Everything is a plain English string.
- **A2.** The short instructions that are repeated often are pairs, { "target": "<the language>", "english": "<English>" }, and both say the same thing. An instruction that needs more than these say, such as one that names a tense or a case, is a plain English string that begins with the English of one of them. Everything else is a plain English string.
- **B1.** Every instruction is a pair. The gloss of a vocabulary entry is a simple definition in the language, with its English in `english`. Rule headings and bodies stay in English. The vocabulary ends with four to six words of conversation (fillers, interjections, and stock replies), each defined by what it does, and the partner uses them.
- **B2.** As B1, and the heading and the body of every rule are pairs as well.
- **C1.** Everything is a pair. Authentic text is the default: the reading part has two passages copied exactly from public-domain editions you opened, each with glosses.

## Rules that earlier lessons broke
- Vocabulary comes BEFORE grammar, so the grammar exercises can and should use your new words. An exercise asks the learner to WRITE only words and forms that an earlier page or an earlier lesson has taught. A sentence to be read may hold a few new words, each with a gloss. An irregular form is shown in a rule or a vocabulary entry before it is asked for.
- An exercise is marked `"fixed": true` only when the listed answers are the only right ones. Where a word can move or be left out, list every natural version, or leave the exercise open. A gap prompt lists both the missing word or words and the whole sentence. A short answer is listed with and without a capital. Say plainly in the instruction what to type.
- Where an English prompt names a person and the language must say whether a man or a woman is meant (a friend, a doctor, a student), the prompt says which, or both are accepted. Where English has one word and the lesson taught two ways to say it, both are accepted.
- Where an English verb such as "take", "bring", or "come" fits several verbs the course has taught, each one that is right in the sentence is accepted. Where the lesson says that two tenses can both say a plan, a prompt about a plan accepts both. A test accepts every answer that the exercise it mirrors accepts.
- A gap that stands before or after a short word of the verb, such as a reflexive pronoun, also accepts the verb typed with that word.
- An instruction is true of every prompt under it, and asks for nothing a plain text field cannot give, such as underlining.
- Where the learner picks out the one word that does not fit, only that word stands out. No other word of the sentence carries a mark of style or feeling.
- A story that returns in a later lesson keeps its causes and the order of its events.
- In a fixed exercise that rewrites a sentence, the answers keep or drop a small word of the source, such as *też*, and both are listed.
- An instruction for a fixed exercise is one that the listed answers obey. The answer that follows the instruction to the letter is listed.
- An example of a regional or an old form is one that standard Polish does not also allow, by the test the rule itself gives.
- A passage of the lesson is quoted word for word, and a cut inside the quotation is marked.
- A question on a passage asserts nothing that the passage leaves in doubt, and a rule's statement about a passage of the lesson is true of that passage.
- A link, written [name](https://…), works in the body of a rule and in the credit under a reading, and nowhere else.
- Every dictation that holds a number says "Write the numbers as words." in its instruction.
- A dictation sentence holds no word or form that sounds like another that would also fit the sentence, such as *ses* and *ces* in French. Where a form could be heard two ways, the rest of the sentence settles it.
- A gap whose prompt has more than one sentence accepts the sentence with the gap by itself, as well as the missing words and the whole prompt. The same holds for one line of an exchange. The line is accepted without its dash and with its capital.
- A gap that stands before a word joined to it in writing, as with French *l’* and *d’*, accepts the answer written with that word.
- A sentence put into a dictation or a test by an editor after the lesson was written is checked as the author's were: its words are taught, and its instruction still fits it.
- A recipe, a notice, or a piece of advice that you word yourself is given plainly, as the course's own text. It is never put in quotation marks or in the mouth of a cook, a doctor, or any other person made up to say it.
- Where a gap offers a list of words to choose among, no gap takes two of them. If two of the listed words would both make a good sentence, change the sentence or say in the instruction what settles it.
- A sentence about time does not go out of date. Give a year, and never "a year ago", "last year", or "today the king is".
- A number, a place, or a cause is given as the source gives it: *about*, *most*, *up to*, *southeast of*, *probably*, *it is said*. A reading does not round a claim up.
- An open task (the conversation, the retelling, the composition) does not lead the learner toward a form that has not been taught. Where the natural sentence would need one, the task says how to say it with what has been taught. A task about the learner's own life (their city, their languages, their work, their nationality) lists the words and phrases they may use, since the lesson cannot have taught everyone's.
- An answer list is written, or built from parts that have each been read. A list made by joining every opening to every ending holds answers that are not English or not the language, such as "every newspapers". Read each list once it is built, and take out what no one would write.
- Where a gloss on hover would give an answer away, the exercise carries `"glosses": false`. That is so where the learner corrects a form written wrongly on purpose, or reads a number or a word whose gloss states it.
- Every listed answer is flawless. Answers in the language are matched exactly, capitals and special letters included, ignoring only . ! ? ; , : and the dash, so list natural variants generously.
- A dictation uses as few words as possible that the learner has never seen written. A dictation that holds a number says "Write the numbers as words." Each word of a dictation sentence has been taught, and so has its word order. A recording is read by a voice of either sex, so its speaker does not say which they are, except as your supplement allows.
- A conversation fits in about 14 turns by the learner. The app begins to wind a conversation down after 16 turns and closes it two turns later, so a task with ten things to do each way cannot be finished. Plan five or six.
- The plate and the picture in line are chosen by the standards in docs/course.md, "Artwork". Read them before you look for a picture. You choose, and nobody approves your choice before the lesson is used, so hold to the standards.
- Hard subjects, hostility in a text, jokes about real people, and lines given to living figures follow "Hard subjects, hostility, and jokes about real people" in docs/course.md. Read it before you choose a passage.
- The conversation, the retelling, and the composition ask only for forms that have been taught. The partner's `brief` (in English, in the model's style) tells the partner to keep to them, lists the words and tenses to keep to, says which level the learner is at and that they may understand more than they can say, and tells the partner to speak slowly, never switch to English, and not correct the learner. Where the partner needs a phrase that was not taught, the scenario gives it to the learner with its meaning.
- An explanation says "always" or "never" only where that is true of every case. Otherwise it says "almost always" or "usually", or names the cases. No example on a page may break a rule stated on that page. Say plainly how the language differs from English.
- A reading tells its story plainly and boldly. It does not stop to weigh sources. Nothing believed false is stated. A story stays a story. A tale that is told as a tale, such as a bear who carried crates of shells or an inventor who dipped his pen in tin, is told whole and without hedging, even where historians doubt it. Only where a sentence reads as history reported, and its source is thin, may it carry a short qualifier, such as "some say that", "true or not, the standard line is that", or "at least one source has it as fact that". The `source` under a reading is ONE short sentence with the name of the article or the work as a link, or "Written for this course." for an invented reading. The full record of what you checked goes into a `provenance` field directly after `source`, which is not shown.
- Facts are real and checked today against a source you actually opened, with curl, the User-Agent "course-fact-check/1.0", and no personal details. Wikimedia limits the rate of requests, its search often fails, and other authors are working at the same time: fetch pages by title, wait 40 seconds between requests, and retry after 120 seconds when refused. For an image, go through the category or the article of the work or the maker on Wikimedia Commons, not through search. Do not write a fact from memory. Where the outline's version of a fact differs from the source, follow the source and say so in notes.md.
- A passage to learn by heart that has an author is copied exactly from a public-domain edition you opened, and the edition is named. A proverb is given in its usual wording.
- The title of a reading or a listening piece uses words the learner knows, or words that have a gloss, since a title shows its glosses on hover.
- The app welcomes the learner itself. Write no welcome into a lesson.
- In English course text, a phrase in the language is cited as *phrase* and its meaning as _meaning_, with no quotation marks. In a table, emphasize a whole word, never part of one. Rule headings carry no asterisks.

## The shape of the parts
- Vocabulary: three pages (four at B2 and C1). Grammar: the rules on two pages, then a page of three fixed exercises, then a page with the one open exercise.
- Reading: the graded reading, with an English `translation` that begins with the translated title. Then a page with the passage to learn by heart (`channel: "authentic"`, given whole in `title`, `paragraphs: []`, a `translation`, and a `source`). Then a page with three or four questions on the reading, each with many accepted answers. A written form that the outline gives (an email, text messages, an advertisement) stands on a further page as a second graded reading.
- Listening: one page. Speaking: the conversation on one page, and a `retelling` block on its own page with minutes [3, 1]. Then the debrief part.
- Test: a page with the fixed exercise and the two translations (each prompt to be translated into English has `"target": true`), a page with the composition (`"long": true`, one empty prompt), and a last page that holds only { "type": "fixlist", "heading": "Answers to review" }. Every test prompt lists `items`.

## How to write
- American spelling and the Oxford comma in all English.
- Say "parentheses", never "brackets", for the marks ( and ).
- Write like a well-loved language textbook. Name a thing literally and use the ordinary word. Prefer two plain sentences to one joined by a colon, a semicolon, or a dash. No flourishes, no "X, not Y" contrasts, no aphorisms, no clever titles.
- Part titles follow the model: "Plate: …", "Vocabulary: …", "Grammar: …", "Reading: …", "Listening and dictation", "Conversation: …", "Feedback: the corrected conversation", "Test: …".

## Before you finish
- Build the large JSON files with a script that writes them to disk. Parse each one (python3 -m json.tool).
- Check by script: the sequence of part kinds; every item id named in section.json exists in your items.json or in the pack's; no new id collides with the pack's; the `persona` is in the pack's voices.json; the last page of the test holds only the fixlist; every dictation sentence is a whole sentence of the listening text; every word form you were to gloss has a gloss; every instruction has the form your level gives it; and every number in "The size of a lesson" is kept.
- Reread every sentence in the language once for spelling, agreement, and form. Reread every answer list.

Your final message: three or four sentences saying what you wrote, the plate you propose, and anything you could not verify. Nothing else.
