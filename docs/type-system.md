# Jeronimo type system

A draft, for Reggie to judge by eye in the app. Where this and the type table in `docs/spec.md` disagree, this is newer and wins.

The aim is that the look of a piece of text tells the reader what kind of text it is, the way it does in a well-set language textbook of the mid twentieth century. That takes few styles, used the same way every time.

## The whole system

- **Four sizes:** 40, 26, 20, and 15 pixels. Nothing is set at any other size.
- **Two weights:** plain and strong.
- **Two faces:** Source Serif 4 for everything that is read; IBM Plex Sans for labels and buttons, in sentence case.
- **Three colors of text:** full, quiet, and faint. The language's ink is kept for the logotype and for things that are clicked.
- **One alignment:** a single text column, flush left. Only the plate that opens a section is centered.

## Roles

Every piece of text takes exactly one role. A role looks the same wherever it appears.

| Role | What it is | Setting |
| --- | --- | --- |
| Title | The name of a section, or of a page outside a language, in title case. At most one per page | Serif, 40, plain |
| Heading | Names what follows it inside a part: a grammar rule, a reading. Also names a group of settings, and a level in the contents of a course | Serif, 26, strong |
| Unit | The number and name of a unit in the contents of a course: "Unit 2: Nouns and Verbs" | Serif, 20, strong |
| Passage | A line of the language given whole to be learned by heart | Serif, 26, plain |
| Explanation | English that explains | Serif, 20, plain |
| Instruction | Tells the learner what to do | Serif, 20, plain: set as explanation, and marked by the imperative |
| The language | Anything in the language being learned, tables included | Serif, 20, plain |
| Its English | The translation beside a word or sentence of the language | Serif, 20, plain, quiet color |
| Prompt | What an exercise asks about, in either language | Serif, 20, plain, quiet color |
| Note | Any attribution (a source, a speaker, a persona and accent, a caption), or a remark about the app itself | Serif, 15, plain, quiet color |
| Label | Names a column or a field; also the text of a button | Sans, 15, strong |
| Outline | In the left column: the section's level and unit, the section's name, then its eight parts | Serif, 20 for the name, 15 for the rest |
| Contents entry | The name of a section in the contents of a course | Serif, 20, plain. Faint when the section is still ahead |

The logotype is a drawing and sits outside the system.

## Rules that follow

- **The language and its English are the same size.** Where English stands beside the language as its translation, it takes the quiet color. A table is set at the size of the text around it.
- **In an exercise the instruction is full color and every prompt is quiet,** whichever language the prompt is in. Color there separates what to do from what to do it to, and says nothing about the language.
- **Weight picks out, color does not.** Inside running text, a cited form of the language is strong. An article in a paradigm is strong. Nothing in the language is colored, with one exception.
- **A correction is marked in the answer itself,** as an editor marks a manuscript. The wrong words are struck out in the quiet color, and the right ones follow, strong and in the complementary color. The line and the weight carry the meaning without the color.
- **Italics have one use:** a word that is mentioned and not used, as in "the word for *a* is **ein**". Headings are never italic.
- **Strong weight is for headings, labels, and cited forms.** An instruction is not strong; its wording marks it.
- **A heading is never smaller than the text under it.**
- **A caption stands below its picture,** as a note of one line. It does not appear on hover.
- **Attributions all look alike.** Who said it, who wrote it, and where it comes from are all notes: small, plain, and quiet.
- **The divisions of a course are always named the same way.** A level is "Level A1". A unit is "Unit 2: Nouns and Verbs". A section's place is "Level A1, Unit 2". The names of units and sections are titles, in title case.
- **In the contents, the next section is marked by the Continue button on its row,** not by weight or color. Sections behind the learner, finished or placed out of, are full color, carry a check in the language's ink, and can be opened. Sections ahead are faint.
- **Titles are in title case; headings and everything else are in sentence case.** "The Gender of Nouns" is a title; "The plural of nouns" is a heading inside it.
- **The outline says where you are.** The part being read is strong, parts already met are plain links, and parts ahead are faint. The body carries no second copy of the part's name.
- **Nothing is centered for effect.** The plate that opens a section is centered, with the section's title under it. Everything else keeps one left edge.

## Writing rules that go with it

- **An instruction is an imperative sentence:** "Translate into German." "Write down the four sentences." Never a fragment such as "To learn by heart."
- **No instruction where the part already says what to do.** A reading needs no "Read this."
- **A note is a full sentence or a plain citation,** never a slogan.
- **Plain textbook phrasing.** Name a thing literally and use the ordinary textbook word: "Feedback: the corrected conversation", "The plural of nouns", "Vocabulary". No appositive flourishes, no "X, not Y" contrasts, no aphorisms, no clever titles.
- **The Oxford comma, always.**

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
| block | 72 | One block of a page and the next |

- Blocks on a page are 72 pixels apart; lines inside a block are 20 apart.
- The left column keeps to one measure, 22 pixels, the height of a line of its text. Two names in the outline stand one measure apart, and the lines of one name stay together. One measure separates the unit from the name of the section. Two separate the heading as a whole from what is above it and below it.
- A source stands 48 pixels clear of the text it credits.
- A short page sits in the middle of the window, with the room around it left empty. A long page scrolls; content that belongs together is not broken up to fit.

## Open questions

- Whether notes and the outline read better in the sans.
- Whether 20 pixels is the right text size once real sections are being studied for an hour at a time.
