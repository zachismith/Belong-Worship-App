# Belong Worship App

Chord charts and lyrics for the Belong Church worship team. It runs in any browser and can be installed on a phone or computer like an app (it is a PWA, a Progressive Web App).

## What it does

- **Three pages**, with tabs in the header (at the bottom on a phone):
  - **Home**: this Sunday's team and songs, the Sundays coming up, and the library at a glance.
  - **Songs**: the song library, searchable by title, author, lyrics or tag, and filterable by tags.
  - **Sundays**: every upcoming Sunday with who is on worship and what they are playing. Past Sundays that had a plan are kept below.
- **Sunday plans.** Open a Sunday and choose **Plan this Sunday** to add the worship team (name and role) and pick songs, set their order and the key to play each in, and add notes. **Open charts** shows that Sunday's songs only, in order and in the chosen keys, with a Next button to move through the set. Changing the key while in a Sunday's charts changes it for that Sunday.
- **Tags** on any song (for example Communion, Upbeat, Christmas): add them under the toolbar on a song, then filter the library by one or more tags.
- **Light and dark mode.** Follows the device until the sun/moon button in the header picks one.
- Ships with three public-domain hymns as samples.
- **Chord charts** laid out like a lead sheet: title, key, tempo and time, section labels (Verse, Chorus, Bridge), and chords set over the syllable they land on.
- **Lyrics only** view, for singers and slides.
- **Transpose** to any key, **Nashville numbers**, text size, and a two-column layout on wide screens. A song with no `{key}` gets its key worked out from its chords, so transposing and numbers still work. The editor's **Key** menu moves a whole song to a new key for good.
- **Hideable, resizable song list** on wide screens: the panel button at the left of the toolbar, or Ctrl+\\, hides it; drag its right edge to resize it (double-click the edge to reset).
- **Chart sizing** follows the space it has: the chart gets bigger when the song list is hidden or the window is wide and smaller in a narrow window. A− and A+ adjust it on top of that.
- **Editor** with a live preview. Songs are written in [ChordPro](https://www.chordpro.org/) style: `A[G]mazing [G7]grace`. Tempo and time signature have their own fields at the top. It has buttons to insert the chords of the song's key, and converts pasted charts with chord lines above lyric lines.
- **PDF import**, including SongSelect chord chart PDFs. SongSelect draws its lyrics and chords as shapes rather than text, so `js/pdf-import.js` reads each letter by matching its outline against Arial (`js/glyphs.js`). The key is read from the chart's "Key - C" line, or worked out from the chords when the chart has none. The result opens in the editor to check before saving. Scanned or photographed PDFs have no shapes or text to read and are not supported.
- **Works offline** after the first visit.

Songs, tags and Sunday plans are saved in the browser's local storage, on that device only. Syncing between devices needs a backend (see Next steps). The data is laid out for that: songs and people have ids, Sunday plans are keyed by date (`YYYY-MM-DD`), and every record carries an `updated` time so a backend such as Firebase can merge changes record by record.

## Run it

There is no build step. Serve the folder with any static web server:

```sh
npx serve .
# or
python3 -m http.server 8000
```

Then open the address it prints. Opening `index.html` straight from the file system works too, but offline support and installing need a server (`localhost` counts).

## Windows desktop app

Belong can be installed on a Windows PC as its own program.

1. Download **Belong-Setup.exe** from the [latest Windows release](https://github.com/zachismith/Belong-Worship-App/releases/tag/desktop-latest).
2. Double-click it. Windows may say "Windows protected your PC" because the installer isn't code-signed: click **More info**, then **Run anyway**.
3. Belong installs for your user account (no admin needed), adds a Belong icon to the Desktop and Start menu, and opens.

The app's files are packaged inside the program, so it runs with no web server. PDF import downloads its PDF reader the first time it is used, so that step needs an internet connection. Uninstall from Windows Settings, Apps.

The installer is built by GitHub Actions (`.github/workflows/desktop.yml`) on every change to `main`. To run the desktop app from source: `cd desktop && npm install && npm start`.

## Website (GitHub Pages)

`.github/workflows/pages.yml` publishes the web app to GitHub Pages on every change to `main`, at `https://zachismith.github.io/Belong-Worship-App/`.

One-time setup: in the repo go to **Settings**, **Pages**, and under **Build and deployment** set **Source** to **GitHub Actions**. Then run the workflow from the **Actions** tab (or push to `main`). GitHub Pages on a private repository needs a paid GitHub plan; on the free plan the repository has to be public.

The site only hosts the app. Songs still live in each browser's local storage until a sync backend is added.

## Install on a phone

1. Open the website (above) or host the folder on any HTTPS static host (Netlify, Vercel or Cloudflare Pages).
2. Open the site on the phone.
3. **iPhone:** Safari, Share, then **Add to Home Screen**. **Android:** Chrome menu, then **Install app**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | Page layout |
| `css/app.css` | Styles, in Belong sage green (`#89b68d`) |
| `js/chordpro.js` | Shared ChordPro helpers (section names, chord detection) |
| `js/app.js` | Pages (Home, Songs, Sundays), Sunday plans, tags, theme, chart rendering, transpose, editor, file import |
| `js/pdf-import.js` | PDF to ChordPro conversion |
| `js/glyphs.js` | Sampled Arial letter outlines for reading SongSelect PDFs |
| `sw.js`, `manifest.webmanifest` | Offline cache and install settings |
| `icons/` | App icons made from the Belong logo |
| `desktop/` | Windows desktop app (Electron): `main.js` opens the app in its own window; `copy-web.js` packages the web files |
| `.github/workflows/desktop.yml` | Builds the Windows installer and publishes it to the latest release |
| `.github/workflows/pages.yml` | Publishes the web app to GitHub Pages |

## Next steps

- Shared song library and sign-in (for example Supabase or Firebase) so the team sees the same songs on every device.
- App Store and Play Store builds by wrapping this app with Capacitor.

Copyrighted songs (including SongSelect downloads) should stay out of this repository. Use them through the app under your church's CCLI license.
