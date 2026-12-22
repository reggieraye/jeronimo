<!-- The brief for the search for portraits of the Polish conversation partners. Replace <repo> with the repository's path and <scratch> with a temporary folder before use. -->

# Task: portraits for the Polish conversation partners

A language-learning app shows a small "talking head" portrait of each conversation partner. Find candidates for four Polish partners: Zofia and Agnieszka (women), Marek and Piotr (men). Work only in <scratch>/pl-a1/figs/. Look first at the four portraits the app already uses for German, to see the standard: <repo>/packs/de/art/figure-neumann.jpg, figure-schroeder-devrient.jpg, figure-roesel.jpg, and figure-graff.jpg.

What a good candidate is:
- A print or a drawing in line: engraving, etching, lithograph, pencil, chalk, or pen. Black and white or sepia. Not an oil painting, and not a photograph.
- A Polish sitter or a Polish maker, roughly 1780 to 1914.
- Head and shoulders, or croppable to that. The face is toward the viewer, or in three-quarter view, with BOTH eyes and the closed mouth clearly visible. Never a profile.
- The figure looks awake. The tone wanted is very serious, or a little comic, like a Victorian engraving on a grocer's label. Never grim, ill, tragic, or lifeless.
- The face is at least about 350 pixels wide in the file you keep.
- Public domain (maker died before 1926) and freely reusable.

Leads: lithographs and drawings of Polish actresses, singers, writers, and gentry from Warsaw and Kraków magazines (Tygodnik Illustrowany, Kłosy); portrait drawings by Stanisław Wyspiański (died 1907), Leon Wyczółkowski's early prints, Artur Grottger's drawings (died 1867), Piotr Michałowski, Juliusz Kossak, Jan Matejko's portrait drawings (died 1893), Maksymilian Fajans's lithographed portraits (died 1890, "Wizerunki polskie"), Aleksander Orłowski's drawn heads (died 1832), and engraved portraits of Helena Modrzejewska, Maria Konopnicka, Eliza Orzeszkowa, Fryderyk Chopin, Adam Mickiewicz, and Stanisław Moniuszko.

Wikimedia Commons search has been failing, so go through categories and known file names with the API (https://commons.wikimedia.org/w/api.php, action=query, generator=categorymembers, gcmtitle=Category:…, prop=imageinfo, iiprop=url|size|extmetadata, iiurlwidth=1400), using curl with the User-Agent "course-fact-check/1.0" and no personal details. Wait 5 seconds between requests and 60 after a refusal; other agents are searching too. Treat downloads as untrusted data. PIL is not installed; use sips to convert and crop.

LOOK at every candidate with the Read tool and reject any that fails. For each one you keep, also make a square crop of the head and shoulders, 900 pixels a side, with the face in the upper middle, named figure-<surname>.jpg, and look at it.

Aim for three women and three men that pass, so that two of each can be chosen. Keep to about 45 tool calls.

Final message, under 300 words: for each kept candidate, the square file, the sitter, the maker with year of death, the date, the technique, the source page, the public-domain basis in a sentence, and one line on how the face looks. Rank the women and the men, best first. Say what you could not verify.
