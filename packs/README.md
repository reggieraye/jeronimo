# Language packs

Each folder here is one language. The app reads these files as they are; adding a language means adding a folder, never changing code.

| File | Holds |
| --- | --- |
| `pack.json` | Name, script, status, colors, the tile painting, the greeting of the welcome (`welcome`, whose `hello` and `english` hold `{name}` for the learner's name, and whose `from` names where the art is from), the accents a learner can choose among (eight at most, and none where one standard is used everywhere), the letters that an English keyboard has no key for (`letters`, one string in lower case, which the app offers as buttons on Windows), the outside dictionary address, and the course |
| `items.json` | Every learnable item: its type, level, frequency rank, the lesson that introduces it, the items it depends on, and a card for each skill reviewed |
| `voices.json` | The speakers: a name, a regional variant, where the accent is from, the voice used with each text-to-speech provider, and, for a speaker with a picture, the art record and where its eyes and mouth are, in percentages |
| `phrases.json` | Short instructions that the app repeats, such as "Fill in the gap.", each with its translation into the language. They change to the language at A2 |
| `placement.json` | The placement test: the same kinds of task at each level from A1 to C1. A language without this file has no placement test |
| `grading.json` | Fifty answers graded by hand, used by `npm run check:grading` to test the grading of open answers. `verifiedBy` names the person who checked the grades |
| `glosses.json` | The gloss shown when a word is hovered, keyed by the lowercase word |
| `art/art.json` | One record per image: a two-line caption, maker, year, source address, and the basis for its public-domain status. The first line of the caption is shown under the picture and has at most 89 characters, so that it keeps to one line |
| `sections/*.json` | One lesson each: eight parts in a fixed order. Each part is a list of pages, and each page a list of blocks that belong together |

## The course

`pack.json` lists the whole course in order under `course`. A course is divided into levels (A1, A2, B1, B2, and C1), each level into units, and each unit into lessons. A unit has a title and about five lessons. A lesson has a title and, once it is written, the path of its file. A lesson with no file is shown in the contents of the course as still to come.

```json
"course": [
  {
    "level": "A1",
    "units": [
      {
        "title": "Nouns and Verbs",
        "sections": [
          { "title": "The Gender of Nouns", "file": "sections/nouns-and-gender.json" },
          { "title": "The Present Tense" }
        ]
      }
    ]
  }
]
```

## The review test of a unit

The last entry of a finished unit is its review test: a lesson file whose only part is a `test`. Give it the title "Review Test" and a file name that ends in `-review.json`. In a test, a `listening` block may leave `text` empty, and is then a dictation alone. A `say` block may hold whole sentences, which need no gloss. An optional `passMark`, from 50 to 100, asks for more than the learner's own threshold.

## The language of the course text

A lesson above A1 gives two versions of its course text wherever its level calls for it. Any text can be written as `{ "target": "Traduce al español.", "english": "Translate into Spanish." }`, and the learner's setting chooses between them. Instructions and the definitions in the vocabulary change at B1, and explanations of grammar at B2. Both versions must have the same questions in the same order. Prompts and answers are never given in two versions. A vocabulary entry with a definition in the language has its English in `english`, which is shown on hover.

## The credit under a reading

`source` is one short sentence, shown under the reading. A name written as `[Hauptmann von Köpenick](https://de.wikipedia.org/wiki/Hauptmann_von_K%C3%B6penick)` is a link. `provenance` holds the full record of editions, pages, and checks, and is not shown.

## Pictures

A list of words or a reading may name a `picture`, which is the `id` of a record in `art/art.json`. It is a small print or drawing in line. It is shown over the list, or before the reading, with the first line of its caption under it. A lesson has at most two. Before a picture is added, run `python3 tools/trim-picture.py` on its file. This crops the file to the edges of the ink, so that the picture lines up with the text.

## Exercises

A prompt may list `answers` that are known to be right. They are accepted at once, with no call to a language model, and any other answer is sent to be graded. An exercise marked `fixed` accepts the listed answers and no others, so it is checked without a connection. Mark an exercise `fixed` only when no other answer is right. Outside a test, a word in a prompt shows its gloss on hover. A prompt in a test may list `items`, which return to the learner's reviews when the answer is wrong. An exercise marked `"glosses": false` draws its prompts without glosses on hover. It is for an exercise where a gloss would give the answer away, such as one that asks the learner to correct a misspelled form whose gloss names the right word. Prompts in a test never show glosses, and prompts in English never do: the app tells them from prompts in the language.

## The placement test

Each of the five levels has eight `words`, a passage and a recording with two questions each, one sentence for `dictation`, two `translations` from English with answers known to be right, and two sentences to repeat. These grow harder in grammar more than in length, and none has more than ten words, so that they do not become a test of memory. `invented` lists words that look real and do not exist, so check each one against a dictionary. A question has four `options`, and `answer` is the number of the right one, counted from 0. Recordings are read by speakers of either sex. A line that says which the speaker is, such as one that gives the speaker's name, is read by a speaker of that sex. The patterns that show this are listed under `speakerCues` in `pack.json`, so add a name or a word there when a line uses a new one. `message` tells the learner what to write, and `conversation` names the partner and tells the language model what to talk about.

## Sounds

Two blocks teach the sounds of a language, in the grammar part of a lesson. A `sounds` block has `pairs`, each with two `options` that differ in one sound and `says`, the number of the one that is played, counted from 0. The learner can hear both words of a pair, in the order given, before the one is played. A `say` block has `words`, each with its `gloss`, which the learner hears, says, and has judged. Neither is graded. On a page, the `say` block comes before the `sounds` block, so that the learner hears a sound in words before being asked to tell it from another. The tests refuse a page that has them the other way around.

## Conversations

A `retelling` block follows the conversation on a page of its own. Its `instruction` asks for the same story again, and `minutes` gives the length of each telling, two at most and the second shorter.

An `items` block is a list of vocabulary under a `heading`. A click on a headword says it, and the recordings of a list are made while the learner reads it. A list marked `"silent": true` is never said aloud. It is for words taught for recognition only, such as the strong words in the Polish lesson on vulgar words.

A `speaking` block names its `persona`, tells the learner what to do in `scenario`, and tells the language model who the partner is and what happens in `brief`. Its `items` are the forms the conversation is built to call for. The grammar rules of the lesson are offered to the model when it corrects, so an error can be shown beside the rule it breaks.

## Words to the learner

A `rule` block with `"aside": true` holds words to the learner that teach no rule, such as the welcome that opens the first lesson of a course. No error in conversation is tied to it.

Run `npm test` after editing a pack. The tests report any file that breaks the format.

## License

The text and data in these packs are licensed under Creative Commons Attribution-ShareAlike 4.0 International (see `LICENSE` in this folder), which the Wiktionary data requires. The images under each `art/` folder are public-domain works and are not covered by that license; the record for each gives its source and the basis for its status.
