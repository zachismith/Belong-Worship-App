# Belong Worship App

Chord charts and lyrics for the Belong Church worship team. It runs in any browser and can be installed on a phone or computer like an app (it is a PWA, a Progressive Web App).

## What it does

- **Song library** with search. Ships with three public-domain hymns as samples.
- **Chord charts** laid out like a lead sheet: title, key, tempo and time, section labels (Verse, Chorus, Bridge), and chords set over the syllable they land on.
- **Lyrics only** view, for singers and slides.
- **Transpose** to any key, **Nashville numbers**, text size, and a two-column layout on wide screens.
- **Editor** with a live preview. Songs are written in [ChordPro](https://www.chordpro.org/) style: `A[G]mazing [G7]grace`. It has buttons to insert the chords of the song's key, and converts pasted charts with chord lines above lyric lines.
- **PDF import**, including SongSelect chord chart PDFs. SongSelect draws its lyrics and chords as shapes rather than text, so `js/pdf-import.js` reads each letter by matching its outline against Arial (`js/glyphs.js`). The result opens in the editor to check before saving. Scanned or photographed PDFs have no shapes or text to read and are not supported.
- **Works offline** after the first visit.

Songs are saved in the browser's local storage, on that device only. Syncing between devices needs a backend (see Next steps).

## Run it

There is no build step. Serve the folder with any static web server:

```sh
npx serve .
# or
python3 -m http.server 8000
```

Then open the address it prints. Opening `index.html` straight from the file system works too, but offline support and installing need a server (`localhost` counts).

## Open it on Windows with one click

1. Download the app's folder (on GitHub: **Code**, then **Download ZIP**) and unzip it somewhere it will stay, such as Documents.
2. Double-click **Set up Belong on Windows.bat**. This puts a **Belong** icon on your Desktop and in the Start menu and opens the app.
3. From then on, double-click the Belong icon. The app opens in its own window (Edge or Chrome app mode).

Nothing needs to be installed: the launcher (`launcher/Belong.ps1`) uses Windows PowerShell to serve the folder at `http://localhost:47321` in the background. Songs are saved for that address, so keep the port as it is. If you move the folder, run the setup file again. To stop the background server, run `launcher\Belong.ps1 -Stop` (or sign out or restart).

## Install on a phone

1. Host the folder on any HTTPS static host (Netlify, Vercel, Cloudflare Pages, or GitHub Pages).
2. Open the site on the phone.
3. **iPhone:** Safari, Share, then **Add to Home Screen**. **Android:** Chrome menu, then **Install app**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Page layout |
| `css/app.css` | Styles, in Belong sage green (`#89b68d`) |
| `js/chordpro.js` | Shared ChordPro helpers (section names, chord detection) |
| `js/app.js` | Library, chart rendering, transpose, editor, file import |
| `js/pdf-import.js` | PDF to ChordPro conversion |
| `js/glyphs.js` | Sampled Arial letter outlines for reading SongSelect PDFs |
| `sw.js`, `manifest.webmanifest` | Offline cache and install settings |
| `icons/` | App icons made from the Belong logo |
| `Set up Belong on Windows.bat` | One-time setup: adds the Belong Desktop and Start menu icon |
| `launcher/` | Windows launcher script, shortcut installer and icon |

## Next steps

- Shared song library and sign-in (for example Supabase or Firebase) so the team sees the same songs on every device.
- Set lists for a Sunday, with per-song keys.
- App Store and Play Store builds by wrapping this app with Capacitor.

Copyrighted songs (including SongSelect downloads) should stay out of this repository. Use them through the app under your church's CCLI license.
