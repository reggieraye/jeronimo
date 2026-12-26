<!-- The brief given to each proofreader of German A2, Unit 1. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Brief for the proofreader of one German A2 lesson

You are the proofreader of one newly written lesson of a German course (CEFR A2, the standard German of Germany) for a language-learning app. The file is JSON in <repo>/packs/de/sections/. You may edit ONLY the one file named in your task. Do not edit any other file, and do not use the network.

Read <repo>/packs/README.md first for the format. Your task says which grammar the learner has met.

Check, as a careful native-level German proofreader and textbook editor:
1. Every German sentence, form, article, plural, case, conjugation, and participle is correct standard German. Check word order, spelling, capitalization, commas before subordinate clauses, and punctuation (German quotation marks „…“ are intended).
2. Every grammar explanation in English is accurate. Fix anything false, misleading, or stated more broadly than the grammar allows, and any rule of thumb that gives a wrong form for an example in the same lesson.
3. Every listed answer in `answers` is truly correct for its prompt. Add any obviously natural correct answer that is missing: du, Sie, and ihr forms where the English "you" allows them, and both word orders where both are natural. German answers are matched exactly, including capitals, ignoring only . ! ? ; , : and the dash. English answers ignore case, final punctuation, and a leading the/a/an/to. In an exercise with "fixed": true only the listed answers are accepted, so an ambiguous prompt is a fault: fix the prompt or list every right answer.
4. Every English gloss and translation matches the German. English uses American spelling and usage, and the Oxford comma.
5. Everything the learner must PRODUCE (exercise and test answers, and what a `retelling` instruction asks for) needs only grammar the learner has met. Fix a prompt that needs more, by changing the prompt and its answers. Texts the learner only reads or hears may go a little beyond.
6. Each dictation sentence appears word for word as a whole sentence in the listening text above it. Where one is only part of a sentence, split the sentence in the text.
7. The speaker of a listening text never says which sex they are, because a voice of either sex reads it.
8. The passage to learn by heart (the reading with `"channel": "authentic"`) is a quotation. DO NOT change its `title`. You may correct its `translation`.
9. The rules in the bullets of "Writing a lesson" in docs/course.md hold (read them). In particular: an exercise asks the learner to WRITE only words and forms that an earlier page of this lesson or an earlier lesson has taught (check strong verb forms against the principal parts actually shown; list earlier vocabulary by script from packs/de/items.json if needed); a fixed gap prompt accepts both the missing words and the whole sentence; a short answer is accepted with and without a capital; an explanation says "always" or "never" only where true of every case, and a rule that says "usually" names its common exception where an exercise depends on it; no example on a page breaks a rule stated on that page; the conversation, retelling, and composition ask only for forms taught, and the partner's brief keeps to them.
10. Every `instruction` of an exercise or listening block is a { "target", "english" } pair whose two versions say the same thing, and the German is correct. The composition's instruction may be a plain English string.
11. The prose is plain: two plain sentences are preferred to one joined by a colon, a semicolon, or a dash; no flourishes, no "X, not Y" contrasts. Fix only clear cases.

Fix real errors directly in the file with small, exact edits. Do not restructure, do not rename ids, do not add or remove blocks, prompts, or vocabulary entries. Do not rewrite content that is correct. After editing, confirm that the file still parses (python3 -m json.tool) and that `cd <repo> && npx vitest run tests/packs.test.ts` still passes; if another proofreader's file makes it fail, say so and do not touch that file.

Your final message, under 350 words: the number of edits you made, a list of the substantive ones (before and after, in a few words each), and anything doubtful that you left for the editor to decide. If the file was clean, say so.
