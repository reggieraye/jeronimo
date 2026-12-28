---
name: drive-app
description: Launches the Jeronimo desktop app in a separate test profile and clicks through it from the command line, to look for dead ends, controls that do nothing, and faults in a page as it is drawn. Use to check a change in the real app, before a release, or when asked to click through or screenshot the app.
---

# Driving the app

The driver speaks to the running app over the DevTools protocol. It needs Node 22 or later and nothing else.

## Start

```sh
npx electron-vite build
npx electron . --remote-debugging-port=9333 --user-data-dir="$SCRATCH/drive-data"   # run in the background
```

`--user-data-dir` keeps the test apart from the real profile. Use an empty folder to begin at first-run setup. Stop the app when done with `pkill -f "user-data-dir=$SCRATCH/drive-data"`.

## Steps

`node tools/drive/cdp.mjs "<step>" "<step>" ...` runs each step in the page, in order. A step is the body of an async function. The helpers in `tools/drive/h.js` are in scope:

| Helper | What it does |
| --- | --- |
| `look()` | Headings, controls, and the first text of the page, as one line |
| `press('Continue')` | Returns a real mouse click on the control whose text begins so. Use `return press(...)` |
| `type(element, 'text')` | Fills a field in the way React hears |
| `all(selector)`, `find(text)` | The visible elements |
| `shot:/path/file.jpg` | As a whole step, saves a screenshot |

Lists that open, such as the list of languages, need `press`. Ordinary buttons also answer `element.click()`.

`tools/drive/walk.js` presses Continue through a lesson and prints one line a page. It stops where Continue changes nothing or is missing.

`tools/drive/pictures.js` counts the pictures on the Course Art page and names those that did not load. Run it in the packaged app after a change to how its pictures are made.

## Cautions

- Play, Check answers on an open exercise, and Begin on a conversation call paid services through Reggie's relay. Press them only for a test with a stated aim, inside his budget of 10 dollars a day.
- The driver cannot hear. Sound needs a person.
- Look at a screenshot before reporting how a page looks.
