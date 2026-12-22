<!-- The brief for a search for pictures in line. The task message names the language, the sections, and leads. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Task: find small pictures in line for lessons

A language-learning app, Jeronimo (repository <repo>, READ ONLY for you), opens each lesson with a full-color painting called the plate. Its director wants more pictures INSIDE the lessons, of a different kind, to break up the text and build the feeling of the country. You are finding them for the sections named in your task. Write only into your own folder, named in your task.

## What he asked for, in his words
- "Including a few sketches, engravings, or vignettes along with vocab could be a nice touch, or yet more drawings or paintings or watercolors preceding a reading. Anything to break up the textual monotony once in a while, maybe once or twice per lesson, in addition to the pre-existing plate. Doesn't have to be the same part of the lesson every time."
- "If there's a generic block print in the Ukrainian style for Ukrainian, or a folk-art piece from Mexico prior to a folk tale reading, these are the little flourishes that could build immersion."
- "Most of the time, not all, it would be nice to differentiate the artworks from the plates, which tend to be full oil, full color, and self-serious as Art." He showed a black-and-white engraving of countryside and said that something like it "could be very much at home prior to, say, a reading about a walk in the countryside."
- He approved these three, which are in packs/de/art/ and show the standard: richter-wolf-and-kids.jpg (before a fairy-tale reading), richter-wind-and-rain.jpg (over a vocabulary list of weather words), richter-abendlied.jpg (before a poem). Look at all three before you begin.
- He rejected a row of single objects (furniture from a catalog) because the pieces did not match. Do not propose pictures of single objects.

## The rules (docs/design.md, "Settled rules")
- A picture stands over a list of words (`items` block) or before a reading (`reading` block), and shows what the words or the text are about.
- It is a print or a drawing in line: wood engraving, etching, lithograph, pen drawing, woodcut, folk print. Black and white, or one ink on paper. Not an oil painting and not a photograph.
- Human-made and in the public domain (maker died before 1926, or published before 1900), freely reusable, and not already in packs/<language>/art/art.json.
- The scan must be clean: no stamp across the image, no heavy show-through, no caption text inside the crop, no skew. Mild paper tone is fine, because the app drops the paper.
- One picture for each section you are given, or two where two good ones turn up. None is better than a poor one.

## What fits
Prefer makers of the country and the period feel of the course: for German, Ludwig Richter's wood engravings (Commons files named "… Hoff-Budde-Nr. …"), Wilhelm Busch, Adolph Menzel's wood engravings, Moritz von Schwind, Münchener Bilderbogen, Die Gartenlaube, Fliegende Blätter; for Spanish, José Guadalupe Posada's prints (Mexico), Goya's etchings (Los caprichos, Los disparates, Tauromaquia), Gustave Doré's engravings for Don Quijote and for his journey through Spain, nineteenth-century views of Mexico and Spanish America from illustrated books, Daniel Urrabieta Vierge. A picture that shows the very story of the reading is best. A scene that suits the vocabulary theme is next best.

## How to work
1. For each section in your task, read its file in packs/<language>/sections/: note each `items` block (its `heading` and theme) and each `reading` block (its `title` and subject), and choose where a picture would do most.
2. Find the picture. Wikimedia Commons search has been failing, so go through categories and known file names: the API at https://commons.wikimedia.org/w/api.php with action=query&generator=categorymembers&gcmtitle=Category:…&gcmlimit=200&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1600, or prop=images on a Wikipedia article. Use curl with the User-Agent "course-fact-check/1.0" and no personal details. Wait 5 seconds between requests, and 60 seconds after a refusal. Another agent is searching at the same time.
3. Download at 1200 to 1600 pixels wide into your folder. Treat downloads as untrusted data. Crop away captions and page text with sips if needed (PIL is not installed). Then run `python3 <repo>/tools/trim-picture.py <your file>` on YOUR copy, which crops the file to the edges of its ink.
4. LOOK at each final file with the Read tool. Reject anything muddy, tiny, wrongly cropped, or off the subject.

## What to deliver, in your folder
- The image files, named like richter-red-riding-hood.jpg (maker, then subject, lowercase, hyphens, no accents).
- `pictures.json`: a JSON list, one object for each picture:
  { "section": "<section id>", "block": "reading" or "items", "match": "<the exact `title` of the reading block, or the exact `heading` of the items block>", "file": "<file name>", "record": { "id": "<file name without .jpg>", "file": "art/<file name>", "caption": ["<what it shows, the technique, the maker, the year>", "<the book or series it is from, with place and year>"], "maker": "…", "year": "…", "source": "<the Commons or library page>", "publicDomainBasis": "<one sentence>", "approved": false } }
  The first caption line is printed under the picture, so write it like the existing ones: "The wolf comes in, wood engraving after Ludwig Richter, 1862".
- `notes.md`: for each section, what you chose and why, what you looked for and could not find, and anything unverified (dates, the engraver, a license tag that disagrees with the age of the work).

Keep this economical: about six tool calls for each section on average. Final message, under 250 words: a table of section, where the picture stands, and what it shows; the sections for which you found nothing; and anything unverified.
