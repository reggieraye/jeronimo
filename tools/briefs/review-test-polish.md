<!-- The brief given to the writer of the review test of a Polish unit. The task names the level, the unit, its outline, its lessons in order, the id of the test, and the one file to create. Replace <repo> with the repository's path before use. -->

# Brief: write the review test of one unit of the Polish course

Write the review test that closes one unit of a Polish course for English speakers, in the language-learning app at <repo>. Your task names the unit, its outline, its lessons in order, the id of the test, and the ONE file you create, in a scratch folder. Edit nothing in the repository, do not use the network, and do not commit.

Other agents are working at the same time. Keep every script, note, and download of yours in the folder your task names, or in a folder of your own beside it, and never in a shared temporary folder. Stop only programs that you started, by their process id.

Read first:
1. packs/README.md, above all "The review test of a unit", "Exercises", and "The language of the course text".
2. docs/course.md, the bullets of "Writing a lesson" and "The review test of a unit".
3. packs/pl/sections/unit-a2-1-review.json IN FULL. It is your model for structure, size, and tone: the same kinds of block in the same order, `title` "Review Test", one part of kind "test", and a last page that holds only the fixlist. Give no `passMark`.
4. The outline of the unit: what the learner knows on arriving, and what the outline says of the test that closes the unit.
5. The lessons of the unit in packs/pl/sections/. Read their vocabulary (items blocks), their rules, and their tests by script, page by page. Proofreaders are editing these files now, so read them once and do not rely on line numbers.

Rules:
- The test draws on every lesson of the unit, in about equal shares: three or four fixed exercises (about 22 prompts in all), six sentences to translate into Polish, five to translate into English (each with `"target": true`), a dictation of six sentences (a `listening` block whose `text` is empty), and one composition of eight sentences (`"long": true`, one empty prompt).
- The learner writes only words and forms that this unit or an earlier one taught. Check words against packs/pl/items.json by script. An irregular form is asked for only if a rule or a vocabulary entry shows it.
- THE SEX OF THE SPEAKER. Wherever the learner writes a form that differs for a woman and a man (the past tense, jestem zmęczona and jestem zmęczony, Polką and Polakiem), list both in `answers`, unless the prompt names the subject or says who speaks. A fixed exercise is about named people, so that each gap has one right form.
- An exercise is `"fixed": true` only when the listed answers are the only right ones. A gap accepts the missing word or words and the whole sentence, and a short answer with and without a capital. Polish answers are matched exactly, including the nine Polish letters, ignoring only . ! ? ; , : and the dash, so list natural variants generously: with and without the subject pronoun, and natural word orders.
- Instructions by level. A1: every instruction is a plain English string ("Translate into Polish.", "Translate into English.", "Fill in the gap. …", and for the dictation "Listen to each sentence, and write it down. You may play a sentence as often as you like."). A2: the repeated short ones are pairs, { "target": "Przetłumacz na polski.", "english": "Translate into Polish." }, { "target": "Przetłumacz na angielski.", "english": "Translate into English." }, { "target": "Uzupełnij lukę.", "english": "Fill in the gap." }, and for the dictation { "target": "Posłuchaj każdego zdania i napisz je. Możesz słuchać zdania tyle razy, ile chcesz.", "english": "Listen to each sentence, and write it down. You may play a sentence as often as you like." }, and an instruction that says more is a plain English string. In English text, a Polish phrase is cited as *phrase* and its meaning as _meaning_.
- From B1 every instruction is a pair, in plain Polish of the second person singular, and so is the heading of the fixlist, { "target": "Odpowiedzi do powtórki", "english": "Answers to review" }. The conditional marks the sex of the speaker as the past does. tools/briefs/language-polish.md has the wording settled at B1 and the spelling of *by*.
- A gap that stands before *się* accepts the verb typed with *się* as well. A fixed gap on the kind of verb or on a case truly allows only one, or accepts both.
- At B2 the test keeps the same blocks in the same order and about the same number of prompts. Its sentences are longer, and its composition asks for ten sentences.
- Each dictation sentence is read alone by a voice of either sex. A sentence in which the speaker's sex shows carries a form that shows it, and no sentence mixes the two. A dictation with a number says "Write the numbers as words."
- Every prompt lists `items`: ids that exist in packs/pl/items.json (check by script).
- American spelling and the Oxford comma. Plain textbook prose.

Before you finish: parse the file (python3 -m json.tool); check every item id by script; reread every Polish sentence for the nine letters, case, gender, and verb form; and reread every answer list. Read src/shared/validate.ts and check by hand that your file would pass.

Final message, under 150 words: what the test holds, and anything doubtful.
- A line the test quotes from a lesson stands on a page the learner reads or in a recording the learner hears. A line that stands only in a partner's `brief` is not quoted.
