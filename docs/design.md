# Jeronimo design

How the app looks and reads: the settled rules, then the type system, then space. Everything a learner sees follows this document, and so does the prose of the project's own documents.

The spiritual inspiration is a mid-1990s DK book. For the purposes of this app, the design drivers are elegance and compositional balance. 

## Settled rules

- Less is more: close to one element per screen, easy wayfinding, never a black background.
- The files in `docs/archive/mockups/` gesture toward the interface and its information structure. They are a direction, not a specification. Do not copy their markup or pixel values as final.
- Pages outside a language use ochre, from wheat to goldenrod. Inside a language one ink predominates; a complementary color appears only where contrast is needed. The inks are Spanish orange-leaning red, German Prussian blue, Russian russet brown, French purple, Italian olive, Polish crimson, Ukrainian sky blue, Mandarin emerald green, and Arabic goldenrod. An ink need not be a national color. What matters most is that the nine look good side by side on the landing page.
- Type follows the system below: four sizes (40, 26, 20, 15), two weights, Source Serif 4 for reading and IBM Plex Sans for labels, buttons, notes, and the left column of a lesson. Every piece of text takes one role from that document and looks the same wherever it appears. Do not introduce a size, weight, or style outside it; if a screen seems to need one, raise it with Reggie.
- Text in the language being learned is set at the same size as the English that explains it, tables included. A form is picked out by weight, never by color, and its English companion differs only by a quieter color. In an exercise the instruction is full color and every prompt is the quieter color, whichever language the prompt is in.
- Italics only for a word that is mentioned and not used; never for headings. No small capitals.
- A heading is never smaller than the text under it. The groups on the Settings page take the heading role.
- Strong weight is for headings, labels, and cited forms of the language. Instructions and attributions are never bold. Every attribution (a source, a speaker, a persona and accent, a caption) is set the same way, as a note.
- A course is divided into levels (A1 to C1), units, and lessons, and the app always shows where the learner is among them. Name them the same way everywhere: "Level A1", "Unit 2: Nouns and Verbs", and "Level A1, Unit 2" for a lesson's place. In the contents of a course a level takes the heading role, a unit is text size and strong, and a lesson is text size and plain. The next lesson is marked by the Continue button on its row. A lesson behind the learner, finished or placed out of, carries a check in the language's ink and stays open for reference.
- The names of units are titles, in title case, like the names of lessons.
- Lesson and page titles are in title case ("The Gender of Nouns"). Headings inside a part, outline entries, and labels are in sentence case.
- One text column, flush left. Only the plate that opens a lesson is centered.
- A page may scroll when its content belongs together in one piece; do not break a chunk up to fit the window. Use the window's empty space generously.
- Write like a mainstream, well-loved language textbook, and avoid the mannerisms of machine-written text. This applies to everything a learner reads and to the project's documents.
  - Name a thing literally. "Feedback: the corrected conversation", not "Debrief: the conversation, corrected". "The plural of nouns", not "Plurals are learned, not derived".
  - No appositive flourishes ("A, B"), no "X, not Y" contrasts, no aphorisms, no puffery, no coy or clever titles.
  - Use the ordinary textbook word: vocabulary, exercise, feedback, sample. Not items, debrief, specimen.
  - Prefer two plain sentences to one joined by a colon, semicolon, or dash.
- Instructions to the learner are imperative sentences ("Translate into German."), never fragments. Give no instruction where the part's name already says what to do.
- Spanish ink is `#C6361C` for now.
- Outside the lessons the app says as little as possible. It gives no advice, encouragement, reminders, or suggestions about how the learner is doing. It speaks up only when the learner must do something before going on, such as entering a key.
- No streaks, badges, mascots, reward sounds, or grade remarks on finished items. Scores appear only on the Scores page, which is reached from "Your data" in Settings. No other page shows a number for how well the learner did, the end of a test included. Learning a language means being comfortable making mistakes, so the app corrects them without keeping a visible tally.
- Artwork is human-made and public domain, chosen by the standards in `docs/course.md`, "Artwork", and approved by Reggie when he certifies a course. Each has a one-line caption that says what it is. The portrait of a conversation partner is the exception, and carries no caption. The book or collection is kept in the image's record, for the credits in the library.
- The caption stands below the artwork, set as a note. It does not appear on hover.
- The credit under a reading is one short note. A name in it that leads to a page carries no underline, and takes the ink under the pointer.
- A gap to fill in is drawn as one line on the baseline, three ems wide.
- The portrait of a conversation partner is a print or a drawing in line. The face is turned to the learner, or nearly so, and both eyes are seen. A portrait in profile is never used, because nobody holds a conversation from the side.
- The figure in a portrait looks awake. It is either very serious or a little comic, in the manner of the engraved heads in Monty Python's animations, or of the Victorian figures on a Trader Joe's label. A face that looks grim, ill, or lifeless is not used.
- Where a photograph of a public-domain work is under an open license that asks for credit, the credit is the last sentence of the caption.
- A lesson may hold one or two small pictures besides its plate. A picture stands over a list of words or before a reading, and it shows what the words or the text are about. It is a print or a drawing in line, in black and white, so that it is not taken for a plate. It keeps the left edge of the text and is at most 560 pixels wide, with its caption under it as a note. Its paper is dropped, so that the lines stand on the page. A picture never stands beside the text. The file of a picture ends where its ink ends, with no margin of paper, because the page lines a picture up by the edges of its file.
- Pictures of single objects are used only as a set drawn in one manner, shown at sizes that agree with one another and standing on one line.
- A plate must look like the work itself. A photograph that shows glare, a reflection, a frame, a gallery wall, a slant, or a color cast is not used, however good the work is. Where no clean photograph can be had, another work is chosen.
- A recording does not name its speaker, unless speakers from different countries are heard together.
- A correction is marked in the learner's own answer: the wrong words struck out in the quiet color, and the right ones written in after them, strong and in the complementary color.
- The logotype is Reggie's own drawing, `src/renderer/src/assets/jeronimo.png`. It holds only a shape, which the ink of the page fills.
- Choosing the artwork that opens a lesson:
  - Prefer a work that matches the subject of the lesson, even allusively or metaphorically.
  - Prefer a work made in the region of the language, or by someone from it.
  - Prefer a horizontal work, which fits the window better.
  - Draw on the master works that museums and Wikimedia Commons have released openly.
- Choosing the painting on a language's tile: it should be evocative and romantic in the old sense, in the academic oil style, by a painter who traveled to or lived in the country, and cropped to a level of detail similar to the other tiles. The tiles keep one look, so every tile is an oil in this manner, and the painter need not come from the country.
- Gender is not color-coded. The largest study of the method (283 learners, 2015) found color alone no better than the plain article.
- No reward sounds. One optional completion sound, recorded from something real, is the limit.
- Small engravings from old books may stand at the head of a reading or a vocabulary page, printed in the language's ink. They are approved in batches from a contact sheet.
- There are no photographs. A place or a thing is shown in artwork. Plain drawings of everyday things, such as a cup or a key, belong to no one culture and may be shared by every course.

## Type

The aim is that the look of a piece of text tells the reader what kind of text it is, the way it does in a well-set language textbook of the mid twentieth century. That takes few styles, used the same way every time.


## The whole system

- **Four sizes:** 40, 26, 20, and 15 pixels. Nothing is set at any other size.
- **Two weights:** plain and strong.
- **Two faces:** Source Serif 4 for the text of a course and of a page; IBM Plex Sans for labels and buttons, in sentence case, and for notes and the left column of a lesson.
- **Three colors of text:** full, quiet, and faint. The language's ink is kept for the logotype and for things that are clicked.
- **One alignment:** a single text column, flush left. Only the plate that opens a lesson is centered.

## Roles

Every piece of text takes exactly one role. A role looks the same wherever it appears.

| Role | What it is | Setting |
| --- | --- | --- |
| Title | The name of a lesson, or of a page outside a language, in title case. At most one per page | Serif, 40, plain |
| Heading | Names what follows it inside a part: a grammar rule, a reading. Also names a group of settings, and a level in the contents of a course | Serif, 26, strong |
| Unit | The number and name of a unit in the contents of a course: "Unit 2: Nouns and Verbs" | Serif, 20, strong |
| Passage | A line of the language given whole to be learned by heart | Serif, 26, plain |
| Explanation | English that explains | Serif, 20, plain |
| Instruction | Tells the learner what to do | Serif, 20, plain: set as explanation, and marked by the imperative |
| The language | Anything in the language being learned, tables included | Serif, 20, plain |
| Its English | The translation beside a word or sentence of the language | Serif, 20, plain, quiet color |
| Prompt | What an exercise asks about, in either language | Serif, 20, plain, quiet color |
| Note | Any attribution (a source, a speaker, a persona and accent, a caption), or a remark about the app itself | Sans, 15, plain, quiet color |
| Field name | Names a setting or a field of a form | Serif, 20, strong. Beside its value, plain and quiet |
| Label | Names a column of a table; also the text of a button | Sans, 15, strong |
| Outline | In the left column: the lesson's level, unit, and lesson, then its eight parts | Sans, 15 |
| Outline name | In the left column: the lesson's name, over its parts | Sans, 20, strong, in a shade a little paler than the quiet color, kept for this name |
| Contents entry | The name of a lesson in the contents of a course | Serif, 20, plain. Faint when the lesson is still ahead |

The logotype is a drawing and sits outside the system.

## Rules that follow

- **The language and its English are the same size.** Where English stands beside the language as its translation, it takes the quiet color. A table is set at the size of the text around it.
- **In an exercise the instruction is full color and every prompt is quiet,** whichever language the prompt is in. Color there separates what to do from what to do it to, and says nothing about the language.
- **Weight picks out, color does not.** Inside running text, a cited form of the language is strong. An article in a paradigm is strong. Nothing in the language is colored, with one exception.
- **A correction is marked in the answer itself,** as an editor marks a manuscript. The wrong words are struck out in the quiet color, and the right ones follow, strong and in the complementary color. The line and the weight carry the meaning without the color.
- **Italics have one use:** a word that is mentioned and not used, as in "the word for *a* is **ein**". Headings are never italic.
- **Strong weight is for headings, labels, and cited forms.** An instruction is not strong; its wording marks it.
- **Size follows importance.** A heading is never smaller than the text under it, and the name of a field is never smaller than its value. Within one size, weight and the quiet color do the ranking.
- **A caption stands below its picture,** as a note of one line. It does not appear on hover.
- **Attributions all look alike.** Who said it, who wrote it, and where it comes from are all notes: small, plain, and quiet.
- **The divisions of a course are always named the same way.** A level is "Level A1". A unit is "Unit 2: Nouns and Verbs". A lesson's place is "Level A1, Unit 2". The names of units and lessons are titles, in title case.
- **A page has one dark button,** for what the learner should do next. On the contents that is Review while reviews are due, and Continue is then outlined. With no reviews due, Continue is the dark one.
- **In the contents, the next lesson is marked by the Continue button on its row,** not by weight or color. Lessons behind the learner, finished or placed out of, are full color, carry a check in the language's ink, and can be opened. Lessons ahead are faint.
- **Titles are in title case; headings and everything else are in sentence case.** "The Gender of Nouns" is a title; "The plural of nouns" is a heading inside it.
- **The outline says where you are.** The lesson's name stands over its parts at the size of the text, strong, in a shade a little paler than the quiet color. The part being read has the full color of the text, parts already met are quiet, and parts ahead are faint. No part is strong, so that none outweighs the others. Every part is a link. The body carries no second copy of the part's name. The review screen has the same column: the learner's place, a rule, the name Review, and one line that counts the reviews.
- **Nothing is centered for effect.** The plate that opens a lesson is centered, with the lesson's title under it, and so is the portrait of a conversation partner. Everything else keeps one left edge.

## Writing rules that go with it

- **An instruction is an imperative sentence:** "Translate into German." "Write down the four sentences." Never a fragment such as "To learn by heart."
- **No instruction where the part already says what to do.** A reading needs no "Read this."
- **A note is a full sentence or a plain citation,** never a slogan.
- **Plain textbook phrasing.** Name a thing literally and use the ordinary textbook word: "Feedback: the corrected conversation", "The plural of nouns", "Vocabulary". No appositive flourishes, no "X, not Y" contrasts, no aphorisms, no clever titles.
- **The Oxford comma, always.**

## The frame

- The logotype has one size, 172 pixels wide, and one place on every screen: the top left, an item from the edges. It is the same in the left menu of a lesson and at the top of every other page. The page of profiles, which opens the app, is the one exception.
- One link stands opposite the logotype, at the top right: Settings on the landing page and on a language's contents, and the name of the profile in Settings.
- The logotype and its link stay at the top of the window when a page scrolls, on a band of the page's paper.

## Controls

There are three kinds, and each has one look.

| Kind | Used for | Look |
| --- | --- | --- |
| Action | Moving the learner on: Continue, Begin, Finish. One to a page, apart from the footer | Filled with the language's ink, 44 high |
| Tool | Doing something inside the page: Play, Hear it, Hear both, Hold to speak, Check answers, Review | A border in the language's ink, 32 high |
| Link | Going somewhere else, or a minor choice in a row: Back, Settings, Remove, Take the test | Plain words in the language's ink, underlined under the pointer. In the left menu a part takes the ink instead, and nothing is underlined |

Every control answers the pointer, answers again when pressed, turns faint when it cannot be used, and pulses while a recording is on its way.

## Space

Every distance on a page is one of ten, and each is named for the relation between the two things it separates. `styles.css` uses no others, and a test holds it to that.

| Name | Pixels | Between |
| --- | --- | --- |
| line | 4 | The lines of one thing: a word and its sentence |
| label | 8 | A thing and what names or belongs to it: a label and its field, a picture and its caption |
| edge | 12 | Text and the rule or box around it |
| text | 20 | The paragraphs and parts of one block |
| beside | 24 | Controls side by side |
| item | 32 | One item of a list and the next |
| column | 40 | Two columns of text |
| group | 48 | One group and the next |
| margin | 56 | The page and the edge of the window |
| block | 64 | One block of a page and the next |

- Blocks on a page are 64 pixels apart; lines inside a block are 20 apart.
- **The rule of the grid.** Every distance is a multiple of 4 pixels, and is one of the ten above. No part of the app keeps a measure of its own.
- **The rule of doubling.** Each step up in relation at least doubles the distance. The lines of one thing stand closest, things of one kind stand twice as far apart or more, and groups stand twice as far again. The eye reads the difference at a glance only when it is that large.
- **Lines of text.** Running text and notes stand on lines one and a half times their size, which is 30 for text at 20. Labels and the left column, which are single lines or short names, stand on lines of about 20.
- **The contents of a course** follow the rule of doubling. Lessons stand 8 apart, units 24, and an open level about 48 clear of the level after it. The name of a level stands 24 above its first unit, and the name of a unit 8 above its first lesson.
- The left column keeps to two distances, 20 and 40. Two parts in the outline stand 20 apart, and the lines of one part stay together. The lesson's name stands 20 above its parts, because it belongs to them. 40 separates the logotype, the place, the search box, and the lesson's name.
- A source stands 48 pixels clear of the text it credits.
- Every page begins at the same height, whether it is short or long. A long page scrolls; content that belongs together is not broken up to fit.
- **Near and far.** Things that belong together stand at most half as far apart as the groups they form. A word and its buttons are a label apart, and one word stands an item from the next. Short rows of one kind, such as pairs of words to tell apart, stand an edge apart.
- A page keeps room for its scrollbar, so nothing moves sideways when one appears, and the scrollbar stands on the page's own paper.
