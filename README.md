# Jeronimo

## About Jeronimo

Jeronimo is a language learning application for desktop. It’s named after the 4th century polyglot Eusebius Hieronymus, or Jerónimo in Spanish. (His facility with language was such that he translated, from three languages into a fourth, the most-published book of all time.)

Jeronimo is born of my frustration with the state of language learning apps, which tend to be either gimmicky, shallow, overpriced, or just unpleasant. The app has two modes: a learning mode, for when you wish to acquire new skills in your target language, and a review mode, for when you only have a few minutes and wish to keep up the skills you’ve already acquired.

The languages currently offered are Spanish, French, Italian, German, Russian, Polish, Ukrainian, Mandarin, and Arabic. If your target language is not offered, I have built a way for you to connect your AI to Jeronimo, enabling the former to build the course inside the latter in accordance with Jeronimo’s learning design principles.

![A German lesson in Jeronimo, open at its plate, Caspar David Friedrich's Moonrise over the Sea, with four of its eight parts done](site/assets/app.png)

## Learning Design

Once you install the app, you begin by taking a 15-minute placement exam, or simply selecting the appropriate level for you in the [A1-C1 CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages) sequence, around which Jeronimo’s levels are structured.

The overall goal is to offer a standard, rigorous, up-to-date curriculum that is shorn of fluff, shortening the learning curve as much as possible without short-changing learning. All language modalities (reading, writing, speaking, and listening) are well-represented in the curriculum. Real-time conversations are invigorating. Feedback is near-instant. Frequent assessments and precisely calibrated [repetition](https://en.wikipedia.org/wiki/Spaced_repetition) ensure long-term content retention.

In short, the journey to fluency is never easy, but you’d be hard-pressed to find a more efficient path than the one offered here. 

If you find any deficit in the interface or the content, or have a feature request, I’d be most grateful to [hear from you about it](https://docs.google.com/forms/d/e/1FAIpQLScupb37uNEljjFtDpXvwCMF6bKPmxH5MaGsmXnmG579NQEa4w/viewform?usp=dialog).

## Data Privacy

The fastest route to fluency is by making mistakes—lots of them. But who wants to make mistakes when someone else is watching? For this reason, I have built Jeronimo with an extremist position on data privacy: your data is stored only on your own computer, where you can download it or delete it as you please. In other words, this is a local app without any cloud-based storage. In fact, outside of real-time conversation and grading, the app doesn’t require an internet connection at all. Turn off the internet or climb a mountain and learn without distraction.

In sum, all of your data lives on your computer and cannot be accessed by anyone else—not even you, if you neglect to back up your data on the settings page. The only exceptions to this policy are conversation and grading, which have to be sent to outside services (like Anthropic and Microsoft), who process data under their own terms. Finally, in the spirit of making Jeronimo easy to try, I am paying out of pocket for those outside services until January 31, 2027, during which time your words pass through my server on their way there.

## Cost

This app is provided as a free service. However, to access the speech and listening tools after January 31, 2027, you will need your own keys to the outside services (e.g. Microsoft’s speech-to-text tool). But even a Jeronimo power user would struggle to rack up more than $20 per month in charges.

## Install

### The Mac app

The app runs on any Mac with macOS 12 or later, with Apple silicon or an Intel processor. That covers MacBooks from 2015 on.

1. Download [Jeronimo-mac.dmg](https://github.com/reggieraye/jeronimo/releases/latest/download/Jeronimo-mac.dmg) and open it.
2. Drag Jeronimo to the Applications folder, and open it from there.

### The Windows app

The app runs on a PC with a 64-bit version of Windows 10 or 11.

1. Download [Jeronimo-windows.exe](https://github.com/reggieraye/jeronimo/releases/latest/download/Jeronimo-windows.exe) and open it.
2. Windows shows a blue screen that says "Windows protected your PC", because the installer is not yet signed. Choose "More info", and then "Run anyway".
3. Jeronimo installs itself and opens. After that it is in the Start menu.

The Windows app is new and has been tested far less than the Mac app.

### From the source, on a Mac or on Windows

This is the way to write a course or to change the app.

You need three free programs. Install any that you lack, with the choices each installer suggests.

| Program | Where to get it | Note |
| --- | --- | --- |
| Git | [git-scm.com](https://git-scm.com/downloads) | A Mac offers to install it the first time you use it |
| Node, 22.12 or later | [nodejs.org](https://nodejs.org), the version marked LTS | |
| Python 3 | [python.org](https://www.python.org/downloads/) | Only for writing courses. On Windows, tick "Add python.exe to PATH" in the installer |

Then, in a terminal:

```
git clone https://github.com/reggieraye/jeronimo.git
cd jeronimo
npm install
npm run dev
```

Jeronimo opens in a window of its own. Make a profile, add a language, and leave the service keys empty until the free period ends. To start it again later, run `npm run dev` in the same folder.

`npm test` runs the automated tests, which need no network and no service keys.

## License

The code is available for noncommercial use under the PolyForm Noncommercial License 1.0.0. See `LICENSE` and `NOTICE`. The language packs in `packs/` carry a share-alike Creative Commons license of their own.
