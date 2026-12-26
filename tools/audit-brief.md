# Learner walk-through: brief

You are testing a desktop language course for English speakers by playing a learner. This is READ-ONLY work: change no files.

## Who you are
A smart adult who knows nothing of the language beyond what the course has taught so far (or, where the lower levels are not written yet, beyond an ordinary course at the levels below), uses the app properly, and reads every page in order. You are adversarial: your job is to find where this learner would be stuck, misled, or marked wrong unfairly. You are not a proofreader of style.

## How the course is stored
Each lesson is one JSON file in packs/<language>/sections/. A lesson has parts in order (art, items [vocabulary], grammar, reading, listening, speaking, debrief, test). Each part has pages, each page has blocks, shown top to bottom. A learner sees one page at a time, in order. Block types: rule (explanation, may have a table), exercise (prompts with accepted answers), items (vocabulary: headword, gloss, example), reading, listening (a recording of `text`, then questions and `dictation` sentences the learner types after hearing them), sounds (hear a word, choose which of a pair it was), say (hear and repeat words), speaking, retelling, debrief. packs/README.md documents the format if you need it. Words in readings can be hovered for an English gloss if they are in packs/<language>/glosses.json; vocabulary taught is in `items` blocks.

Typed answers in the language must match an accepted answer EXACTLY, capitals and accented letters included; only the marks . ! ? ; , : and the dash are ignored. English answers ignore capitals and a leading the/a/an/to. This exact match decides only in an exercise marked `"fixed": true`. In every other exercise, questions on a reading included, an answer that is not listed is sent to a language model to be graded, so do not report a missing answer there.

## What to do
Walk the files assigned to you below, in order, page by page. For each exercise, question, and dictation line, actually work out what this learner would answer using ONLY what earlier pages (of this lesson and of earlier lessons in the course order) taught, then compare with the accepted answers.

Report ONLY problems that would disrupt learning, such as:
- Being asked to produce or recognize something not yet taught or heard (a word, a form, a sound, a rule), where a gloss does not rescue it.
- A correct or reasonable answer that the exact matcher would reject (a missing accepted variant, capital at sentence start, ß/ss, alternative word order, a synonym).
- A prompt with more than one defensible answer, or an instruction that does not say what to type.
- An explanation that is wrong, contradicts another page, or would lead to a wrong answer later.
- Too big a jump: a page that needs far more than was taught.
- A task that cannot be done as built (for example, a question about a recording whose answer is not in the recording).
Do NOT report: look and feel, wording taste, missing features you would like, or anything minor. Do NOT report mere difficulty.

Stop when you have 8 solid findings or have covered the assignment, whichever comes first. Depth on real problems beats coverage. Verify each finding against the file before reporting it; quote exact text.

## Report format (plain text, under 500 words)
For each finding, most serious first:
- Severity: blocks / misleads / frustrates
- Where: file, part kind, page number, and the quoted prompt or sentence
- What happens to the learner, in one sentence
- General rule this suggests for ALL courses (one sentence), or "one-off"
End with one line: how much of your assignment you covered.
