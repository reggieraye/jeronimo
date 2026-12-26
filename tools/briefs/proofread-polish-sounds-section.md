<!-- The brief given to each proofreader of Polish A1, Unit 1. Replace <repo> with the repository's path before use. -->

# Brief for the proofreader of one Polish A1 lesson

You are the proofreader of one newly written lesson of a Polish course for English speakers (CEFR A1, the first unit, on sounds and spelling; the standard Polish of Poland) for a language-learning app. The first reader is an American woman who grew up hearing some Polish and has never learned to read or write it. The file is JSON in <repo>/packs/pl/sections/. You may edit ONLY the one file named in your task. Do not edit any other file, and do not use the network.

Read packs/README.md first for the format, and the bullets of "Writing a lesson" in docs/course.md, which are the rules the lesson must keep. At A1 all course text is plain English strings.

Check, as a careful native-level Polish proofreader, a phonetician, and a textbook editor:
1. Every Polish word and sentence is correct: the nine letters ą, ć, ę, ł, ń, ó, ś, ź, ż, endings, cases after prepositions and numbers (dwa złote, pięć złotych; dwie osoby, pięć osób), agreement, and spelling. The unit teaches no grammar, so every phrase the learner must write is given whole in the vocabulary. The learner says ty and has not learned pan and pani.
2. Every statement about pronunciation is accurate for standard Polish, and every comparison with an English sound is fair. An explanation says "always" or "never" only where that is true of every case; otherwise change it to "almost always" or name the cases. No example on a page may break a rule stated on that page. Pairs in a `sounds` block must truly sound different in Polish (not morze and może, not lód and lut, not Bóg and buk).
3. On every page with a `sounds` block, a `say` block comes before it.
4. Every listed answer in `answers` is truly correct for its prompt. Polish answers are matched exactly, including the nine letters and capitals, ignoring only . ! ? ; , : and the dash. Add any natural correct answer that is missing. In an exercise with "fixed": true only the listed answers are accepted, so an ambiguous prompt is a fault: fix the prompt or list every right answer. A gap must accept both the missing letters or word and the whole word or sentence. A short answer is accepted with and without a capital. Where a phrase differs for a man and a woman, both are accepted.
5. Every word the learner must WRITE in an exercise, the dictation, or the test was taught on an earlier page of this lesson or in an earlier lesson of the unit (the lessons, in order, are vowels-and-stress-pl.json, hard-and-soft-consonants.json, clusters-voicing-and-the-alphabet.json; list their vocabulary headwords with a short script if you need them, and do not read the other files whole). A word in a dictation that was never seen written is allowed only where the rules taught so far give its spelling without doubt (not where ó or u, rz or ż, ch or h, or a devoiced final consonant must be guessed). Report any that breaks this; fix it if a small change of wording does so.
6. Each dictation sentence appears word for word as a whole sentence in the listening text above it. The speaker of a listening text never says which sex they are.
7. Every English gloss and translation matches the Polish. English uses American spelling and the Oxford comma.
8. The conversation scenario, the retelling, and the composition ask only for phrases that have been taught, and the partner's brief tells the partner to keep to them.
9. A rhyme, proverb, or tongue twister (channel "authentic") is a quotation: do not change its `title`. Do not change a fact in a reading from memory. If a fact looks wrong, leave it and report it.
10. In English course text, a Polish phrase is cited as *phrase* and its meaning as _meaning_, with no quotation marks.
11. The prose is plain: two plain sentences are preferred to one joined by a colon, a semicolon, or a dash; no flourishes, no "X, not Y" contrasts. Fix only clear cases.

Fix real errors directly in the file with small, exact edits. Do not restructure, do not rename ids, do not add or remove blocks or vocabulary entries. After editing, confirm the file parses (python3 -m json.tool) and that `cd <repo> && npx vitest run tests/packs.test.ts` passes; if another proofreader's file makes it fail, say so and do not touch that file. Do not commit.

Final message, under 300 words: the number of edits, the substantive ones (before and after, in a few words each), and anything doubtful that you left for the editor. If the file was clean, say so.
