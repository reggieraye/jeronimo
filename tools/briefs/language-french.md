<!-- The supplement for French to tools/briefs/author.md. It holds only what is particular to French. -->

# French

- **The variety.** The standard French of France is the learner's model. About one listening piece in five is from elsewhere, such as Quebec, Belgium, Switzerland, or West Africa, and its origin is labeled. The first learners are American high-school students.
- **The pack** is packs/fr/. Its three lessons were written before the shared brief and are not models. **The model lesson** is packs/pl/sections/two-kinds-of-verb.json, for its structure, its tone, and its sizes. For a lesson of the first unit, on sounds, the models are packs/pl/sections/hard-and-soft-consonants.json and packs/es/sections/consonants-es.json.
- **Partners:** Camille and Julien, who are French, and Maude and Étienne, who are from Quebec. They say *tu* at A1 and A2, except where a lesson teaches *vous*. A scene with a stranger, a shopkeeper, or an official says *vous*, as the French do.
- **Sources for facts:** French Wikipedia at https://fr.wikipedia.org/w/index.php?title=TITLE&action=raw and French Wikisource at https://fr.wikisource.org/w/index.php?title=TITLE&action=raw. Makers for pictures in line: Honoré Daumier, Gavarni, Grandville, Gustave Doré, Jacques Callot, the images of Épinal, and the engravings of *L'Illustration* and *Le Magasin pittoresque*.
- **Ids** look like `fr.noun.maison`, `fr.verb.parler`, `fr.word.hier`, `fr.chunk.il-y-a`, and `fr.rule.short-name`, with accents left off, ç written c, and œ written oe.
- **Headwords.** A noun is one item with its article, as "la maison". Where the article is *l'*, the gender follows, as "l'école (f.)". A noun or an adjective with an irregular plural or feminine gives it, as "le journal, les journaux" and "beau, belle". An adjective is headed with both forms, as "petit, petite". A verb with an irregular form the lesson needs gives that form in its entry.
- **Instructions from A2 on,** word for word, said with *vous*: "Traduisez en français." / "Translate into French."; "Traduisez en anglais." / "Translate into English."; "Complétez la phrase." / "Fill in the gap."; "Récrivez la phrase." / "Write the sentence again."; "Répondez en anglais." / "Answer in English."; "Écoutez le texte une fois sans le lire. Écrivez ensuite les cinq phrases que vous entendez." / "Listen to the text once without reading it. Then write down the five sentences that are read to you.". French quotation marks are « … ».
- **Spelling.** The traditional spelling is taught (*août*, *coût*, *maîtresse*, *oignon*). Where the rectifications of 1990 allow another (*aout*, *cout*, *maitresse*, *ognon*), a fixed exercise accepts it too. An apostrophe is written ’ in texts. The app treats ’ and ' as the same in answers.
- **Punctuation.** French prints a space before ? ! : and ; and inside « ». Write texts so. The app ignores these marks in answers.
- **Slang.** Every course teaches the slang of the learner's variety: a little in B2, and at least one unit at C1. It is brief, and for understanding first. From B2, put a few of the commonest colloquial words of France into a lesson's conversation and listening piece, a few at a time, each with a gloss.
- **Words of conversation from B1:** such as *ben*, *bah*, *du coup*, *quoi*, *voilà*, and *bref*.

## The sex of the speaker
French marks the sex of the subject in adjectives and some nouns said of oneself (*je suis content*, *je suis contente*; *je suis étudiant*, *je suis étudiante*), and in the past participle of a verb conjugated with *être* (*je suis allé*, *je suis allée*). Many of these pairs sound the same and are written differently. Wherever a lesson meets this, these rules hold.
- Wherever the learner writes a first-person or second-person form of this kind from an English prompt, list both forms in `answers`, for example "Je suis allé au marché." and "Je suis allée au marché.". The same holds for "we", for plural "you", and for "they", unless the prompt names the group. In a fixed exercise, either the prompt settles the sex (a named subject, or "(a woman speaks)") or both are listed. Say on an early grammar page that the learner writes the form that fits them, and that the app accepts both.
- A recording is read by a voice of either sex. A listening text told in the first person keeps to one sex throughout and puts a form that shows it in its first sentence, and each dictation sentence that is in the first person carries its own form. packs/fr/pack.json has no `speakerCues` yet, so list in notes.md every form in your texts by which a listener would know that the speaker is a woman or a man. The editor adds them to the pack.
- The conversation partner does not know whether the learner is a woman or a man. The `brief` tells the partner to listen for the learner's own forms and to use the matching ones, and until then to ask in ways that need no such form.

## Answers
Elision is part of spelling: *j'aime*, *l'école*, *qu'il*, and an answer is wrong without it. So are accents, the cedilla, and the hyphen of an inverted question (*Parlez-vous*). List the answer with *tu* and with *vous* where the English "you" allows both, with *on* and with *nous* where both are natural for "we", and with the three ways of asking a question (*Tu viens ?*, *Est-ce que tu viens ?*, *Viens-tu ?*) once each has been taught. A negative sentence that the learner writes keeps its *ne*. No exercise asks for the gender, the plural, or the feminine of a word that has not been taught.

## Recordings
A recording is read by a voice of either sex, so its speaker never says which they are, except as the part on the sex of the speaker allows.

## What the app's matcher already does for French

- It takes an i or a u with or without its circumflex (*connait*, *plait*, *diner*, *aout*), except in *sûr*, *dû*, *mûr*, and *jeûne*. No answer list needs the second spelling for that.
- It takes *œ* typed as *oe*.
- It takes *clef* for *clé*, and *clefs* for *clés*.
- It does not drop a hyphen. An answer with *week-end* lists *weekend* as well.
