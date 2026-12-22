<!-- The brief for the writer of the Polish placement test. A second agent then proofread the file. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Task: the Polish placement test

Write the placement test of the Polish course in the language-learning app at <repo>. Create ONE file, <scratch>/pl-a1/place/placement.json, and edit nothing in the repository.

Read first: packs/README.md, "The placement test"; docs/course.md, the section "Placement"; and packs/de/placement.json and packs/es/placement.json IN FULL. They are your models: your file has exactly the same keys and shape (`words`, `invented`, `passages`, `recordings`, `dictation`, `translations`, `message`, `repeats`, `conversation`), the same number of entries at each of the five levels A1 to C1, and tasks of the same size.

What each part must be, in Polish:
- `words`: eight real Polish words at each level, chosen by frequency and by the level at which a learner meets them (A1: the commonest words of daily life; C1: educated vocabulary). `invented`: words that look Polish and do not exist; check each against what you know of the dictionary, and avoid anything that is a real word, a name, or a regional form.
- `passages` and `recordings`: a short text at each level with two questions each, four options a question, `answer` counted from 0. They grow harder in grammar more than in length, and none has more than the models' length. A recording is read by a speaker of either sex, so its speaker never says which they are: in Polish this means no first-person past tense or conditional (byłem, byłam, chciałbym) and no first-person adjectives that show sex (zmęczony, gotowa) in any recording, dictation sentence, or sentence to repeat. Use the present tense, the third person, or the plural.
- `dictation`: one sentence at each level. `repeats`: two sentences at each level, none over ten words.
- `translations`: two English sentences at each level with Polish answers known to be right, and generous variants: where the speaker's sex shows in Polish, list both forms (byłem and byłam); where word order is free, list the natural orders; ty and pan or pani where English "you" allows.
- `message` and `conversation`: as in the models. The partner is one of the names in packs/pl/voices.json (Zofia, Marek, Agnieszka, Piotr).

The first person to take this test is an American woman who grew up hearing Polish and speaks some. Such a learner often understands and speaks above the level at which she reads and writes, so make sure the A1 and A2 reading and dictation tasks truly test spelling with the Polish letters (ą, ę, ł, ó, ś, ć, ź, ż, ń, rz, sz, cz), and that the listening tasks test understanding of natural speech.

Every Polish sentence must be flawless standard Polish: case endings, aspect, agreement, and spelling. Reread each one. English uses American spelling and the Oxford comma.

Before you finish: parse the file; compare its shape with packs/de/placement.json by script (same keys, same counts at each level, each question with four options and an `answer` from 0 to 3).

Final message, under 150 words: what the test holds, and anything doubtful.
