# Language packs

Each folder here is one language. The app reads these files as they are; adding a language means adding a folder, never changing code.

| File | Holds |
| --- | --- |
| `pack.json` | Name, script, status, colors, the tile painting, regional variants (eight at most), the outside dictionary address, and the course |
| `items.json` | Every learnable item: its type, level, frequency rank, the section that introduces it, the items it depends on, and a card for each skill reviewed |
| `glosses.json` | The gloss shown when a word is hovered, keyed by the lowercase word |
| `art/art.json` | One record per image: a two-line caption, maker, year, source address, and the basis for its public-domain status |
| `sections/*.json` | One section each: eight parts in a fixed order. Each part is a list of pages, and each page a list of blocks that belong together |

## The course

`pack.json` lists the whole course in order under `course`. A course is divided into levels (A1, A2, B1, B2, and C1), each level into units, and each unit into sections. A unit has a title and about five sections. A section has a title and, once it is written, the path of its file. A section with no file is shown in the contents of the course as still to come.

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

Run `npm test` after editing a pack. The tests report any file that breaks the format.

## License

The text and data in these packs are licensed under Creative Commons Attribution-ShareAlike 4.0 International (see `LICENSE` in this folder), which the Wiktionary data requires. The images under each `art/` folder are public-domain works and are not covered by that license; the record for each gives its source and the basis for its status.
