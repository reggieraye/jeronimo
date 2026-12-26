<!-- The brief given to each proofreader of Spanish A1, Unit 1. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Brief for the proofreader of one Spanish A1 lesson

You are the proofreader of one newly written lesson of a Spanish course for English speakers (CEFR A1, the first unit, on sounds and spelling; Mexican Spanish is the learner's model) for a language-learning app. The file is JSON in <repo>/packs/es/sections/. You may edit ONLY the one file named in your task. Do not edit any other file, and do not use the network.

Read packs/README.md first for the format, and the bullets of "Writing a lesson" in docs/course.md, which are the rules the lesson must keep. At A1 all course text is plain English strings.

Check, as a careful native-level Spanish proofreader, a phonetician, and a textbook editor:
1. Every Spanish word and sentence is correct: accents, ñ, agreement, ¿ and ¡, spelling. What the learner must produce uses tú and never vosotros or usted.
2. Every statement about pronunciation is accurate for Mexican Spanish, and every comparison with an English sound is fair. An explanation says "always" or "never" only where that is true of every case; otherwise change it to "almost always" or name the cases. No example on a page may break a rule stated on that page. Pairs in a `sounds` block must truly sound different in Mexican Spanish.
3. On every page with a `sounds` block, a `say` block comes before it.
4. Every listed answer in `answers` is truly correct for its prompt. Spanish answers are matched exactly, including accents, capitals, ¿ and ¡, ignoring only . ! ? ; , : and the dash. Add any natural correct answer that is missing. In an exercise with "fixed": true only the listed answers are accepted, so an ambiguous prompt is a fault: fix the prompt or list every right answer. A gap must accept both the missing letters or word and the whole word or sentence. A short answer is accepted with and without a capital.
5. Every word the learner must WRITE in an exercise, the dictation, or the test was taught on an earlier page of this lesson or in an earlier lesson of the unit (the earlier lessons, in order, are vowels-and-stress.json, consonants-es.json, linking-and-the-alphabet.json; list their vocabulary headwords with a short script if you need them). Report any that was not; fix it if a small change of wording does so.
6. Each dictation sentence appears word for word as a whole sentence in the listening text above it. The speaker of a listening text never says which sex they are.
7. Every English gloss and translation matches the Spanish. English uses American spelling and the Oxford comma.
8. The conversation scenario, the retelling, and the composition ask only for phrases that have been taught, and the partner's brief tells the partner to keep to them.
9. A rhyme, proverb, or tongue twister (channel "authentic") is a quotation: do not change its `title`.
10. The prose is plain: two plain sentences are preferred to one joined by a colon, a semicolon, or a dash; no flourishes, no "X, not Y" contrasts. Fix only clear cases.

Fix real errors directly in the file with small, exact edits. Do not restructure, do not rename ids, do not add or remove blocks or vocabulary entries. After editing, confirm the file parses (python3 -m json.tool) and that `cd <repo> && npx vitest run tests/packs.test.ts` passes; if another proofreader's file makes it fail, say so and do not touch that file.

Final message, under 300 words: the number of edits, the substantive ones (before and after, in a few words each), and anything doubtful that you left for the editor. If the file was clean, say so.
