<!-- The supplement for Polish to tools/briefs/author.md. It holds only what is particular to Polish. -->

# Polish

- **The variety.** The standard Polish of Poland. The first reader is an American woman who grew up hearing some Polish and speaks some, and who is learning to read and write it.
- **The pack** is packs/pl/. **The model lesson** is packs/pl/sections/two-kinds-of-verb.json. For a lesson of the first unit, on sounds, it is packs/pl/sections/hard-and-soft-consonants.json.
- **Partners:** Zofia, Marek, Agnieszka, and Piotr. They say *ty* at A1 and A2, except where a lesson teaches *pan* and *pani*.
- **Sources for facts:** Polish Wikipedia at https://pl.wikipedia.org/w/index.php?title=TITLE&action=raw and Polish Wikisource at https://pl.wikisource.org/w/index.php?title=TITLE&action=raw. Makers for pictures in line: Norblin, Orłowski, Kossak, Andriolli, Kostrzewski, Wyspiański, and the engravings of *Tygodnik Illustrowany* and *Kłosy*.
- **Ids** look like `pl.noun.wies`, `pl.verb.mieszkac`, `pl.word.wtedy`, `pl.chunk.rok-temu`, and `pl.rule.short-name`, with every Polish letter written plain (a for ą, l for ł, z for ż and ź).
- **Headwords.** A noun is one item with its plural, as "wieś, wsie". Before A2 a verb is headed with its infinitive alone, and its entry gives the forms of the present that the rules do not give. From A2, Unit 1, on, a verb with a pair is one entry headed with both kinds, the imperfective first, as "pisać, napisać".
- **Instructions from A2 on,** word for word: "Przetłumacz na polski." / "Translate into Polish."; "Przetłumacz na angielski." / "Translate into English."; "Uzupełnij lukę." / "Fill in the gap."; "Napisz zdanie jeszcze raz." / "Write the sentence again."; "Odpowiedz po angielsku." / "Answer in English."; "Posłuchaj tekstu jeden raz. Potem napisz pięć zdań, które usłyszysz." / "Listen to the text once. Then write down the five sentences that are read to you.". Polish quotation marks are „…”.
- **From B1 on,** where instructions and definitions are in Polish, packs/es/sections/present-subjunctive-es.json shows how an instruction pair and a definition in the language are written, with the English of a definition in `english`. From B2, packs/es/sections/imperfect-subjunctive.json shows a rule whose heading and body are pairs. Write the Polish of an instruction plainly, in the second person singular (*Przetłumacz*, *Uzupełnij*, *Napisz*, *Odpowiedz*, *Posłuchaj*), and keep one wording for one instruction throughout the lesson. A definition uses only words the learner knows.
- **Words of conversation from B1:** such as *no*, *właśnie*, *no nie*, *serio?*, and *daj spokój*.

## The sex of the speaker
Polish marks the sex of the subject in the past tense, in the conditional, and in adjectives and some nouns said of oneself (*jestem zmęczona*, *jestem zmęczony*; *jestem Polką*, *jestem Polakiem*). Wherever a lesson meets this, these rules hold.
- Wherever the learner writes a first-person or second-person form of this kind from an English prompt, list both forms in `answers`, for example "Byłem w domu." and "Byłam w domu.". The same holds for "we" (*byliśmy*, *byłyśmy*) and for plural "you" and "they", unless the prompt names the group. In a fixed exercise, either the prompt settles the sex (a named subject, or "(a woman speaks)") or both are listed. Say on an early grammar page that the learner writes the form that fits them, and that the app accepts both.
- A recording is read by a voice chosen by the first form in its text that says the speaker is a woman or a man: a past form in *-łam* or *-łem*, or one of the patterns under `speakerCues` in packs/pl/pack.json. So a listening text told in the first person keeps to one sex throughout, and puts such a form in its first sentence. Each dictation sentence is read alone, so a first-person dictation sentence carries its own form. List in notes.md any word your texts use that should be added to those patterns.
- The conversation partner does not know whether the learner is a woman or a man. The `brief` tells the partner to listen for the learner's own forms and to use the matching ones, and until then to ask in ways that need no such form. The scenario and the composition tell the learner to use the forms that fit them.

## Answers
Polish word order is free and the subject pronoun is usually left out. Where a word can move or be left out, list every natural version: both sexes, with and without the pronoun, and both kinds of verb where the English allows both. No exercise asks for the gender, plural, case form, or past stem of a word that has not been taught.

## Before the genitive is taught
A verb with *nie* takes its object in the genitive. Until A1, Unit 4, has taught it, no exercise negates a verb that has a noun object, and every open task tells the learner not to.
