<!-- The brief used to bring the Spanish section on object pronouns down from C1 to A2. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Task: bring one Spanish section down from C1 to A2

The section packs/es/sections/object-pronouns.json in <repo> ("Direct and Indirect Object Pronouns") was written as a C1 sample and has been moved to A2, Unit 1, where its grammar belongs. Its vocabulary and grammar are right for A2, but its readings, listening text, conversation, and some examples were written for a C1 reader. Rewrite those so that a learner who has finished A1 and the A2 section before it (packs/es/sections/preterite-and-imperfect.json: the preterite and the imperfect) can do every page.

Read first: docs/course.md ("The rules in brief", "Writing a section", "Editorial vision"), packs/README.md, then object-pronouns.json in full, then preterite-and-imperfect.json as the model of an A2 section (level of the reading, length, kinds of question).

You may edit ONLY packs/es/sections/object-pronouns.json in the repository. Write new gloss entries to <scratch>/es-a1/op/glosses.json (same format as packs/es/glosses.json, only keys that file lacks) and your notes to <scratch>/es-a1/op/notes.md.

What to do:
1. Keep the ids, the parts, their order, the item ids, the plate, and the vocabulary entries. Keep the structure of pages and blocks.
2. Grammar a learner at A2 may use and must produce: the present, the preterite, the imperfect, ir a with an infinitive, affirmative tú commands of common verbs, and the object pronouns this section teaches. Nothing else. No subjunctive anywhere the learner must produce it, which rules out negative commands such as "No me lo digas"; replace such examples. No pluperfect, no conditional, no future tense.
3. Write a new graded reading of 120 to 160 words in four short paragraphs, full of object pronouns, resting on real events or facts checked today against a source you opened (curl with the User-Agent "course-fact-check/1.0", no personal details; Spanish Wikipedia at https://es.wikipedia.org/w/index.php?title=TITLE&action=raw; wait 20 seconds between requests and retry after 60 seconds when refused). Name the source. Give its English `translation`, and rewrite its questions with generous accepted answers.
4. Replace the passage to learn by heart (now the opening of Don Quijote, which has no object pronouns and is far above A2) with a short traditional saying or verse that shows object pronouns, in its usual wording, such as "Dime con quién andas, y te diré quién eres" (check its wording; note that "diré" is a future form, so gloss it and say so in the source line, or choose a saying with only A2 forms).
5. Rewrite the listening text (three short paragraphs) and its five dictation sentences at A2. Each dictation sentence is a whole sentence of the listening text, word for word. The speaker never says which sex they are.
6. Check every rule, example, exercise, and test prompt. Fix: the gloss "Tell me. Do not tell me." where the example changes; any rule that says "the indirect comes first" without covering "se me olvidó" if that form is still used (either explain it in one sentence or drop the form from the section's text); every exercise or test prompt that needs grammar outside the list in point 2; and every listed answer. Add natural accepted answers (with and without the subject pronoun, synonyms such as contestar and responder, auto and coche and carro). An exercise is `"fixed": true` only when the listed answers are the only right ones; a gap accepts the missing words or the whole sentence.
7. The conversation `scenario` and `brief`, the retelling, and the composition must ask only for A2 forms, and the brief must tell the partner to keep to them and that the learner is at A2.
8. Course text may be plain strings or { "target", "english" } pairs; keep whichever form each field has now, and keep pairs in step.
9. American spelling, the Oxford comma, plain textbook prose: two plain sentences over one joined by a colon, semicolon, or dash; no "X, not Y" contrasts.

Before you finish: parse the file; run `cd <repo> && npx vitest run tests/packs.test.ts` and make it pass (a missing gloss may be reported until your glosses are merged; say so if that is the only failure); reread every Spanish sentence.

Final message, under 250 words: what you replaced, the source of the new reading, and anything doubtful.
