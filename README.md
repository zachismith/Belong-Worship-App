# Belong Worship App

Chord charts and lyrics for the Belong Church worship team. It runs in any browser and can be installed on a phone or computer like an app (it is a PWA, a Progressive Web App).

## What it does

- **Three pages**, with tabs in the header (at the bottom on a phone):
  - **Home**: the next service's team and songs, the services coming up, and the library at a glance. Clicking a service opens its charts.
  - **Songs**: the song library, searchable by title, author, lyrics or tag, and filterable by tags.
  - **Services**: every upcoming Sunday, plus any service added by hand, as wide cards with who is on worship, what they are playing, and **Go to charts** and **Plan service** buttons. Five show at first; **Show more services** adds more. Past services that had a plan are kept below.
- **Adding a service.** Editors choose **Add service** on the Services page and give it a title and a date (for example Christmas Eve on December 24). It opens ready to plan, and its title and date can be changed later in the plan, where it can also be deleted. Any Sunday can be given a title too.
- **Removing a service.** Editors choose **Remove** on a service's card (tap twice), or **Remove this Sunday** / **Delete service** while planning. An added service is deleted. A removed Sunday drops out of every list, keeps its plan, and can be brought back under **Removed Sundays** at the bottom of the Services page.
- **Service plans.** Open a service and choose **Plan this service** to add the worship team (name and role) and pick songs, set their order and the key to play each in, and add notes. **Open charts** shows that service's songs only, in order and in the chosen keys, with a Next button to move through the set. Changing the key while in a service's charts changes it for that service. Each song in a plan can also have a capo (**No capo**, or **Capo 1** to **Capo 11**), set for that service only; it shows on the chart as Capo and next to the song in the service's list. While viewing a service's charts, the plan's notes show below its songs in the left sidebar (below the chart on phones and narrow windows, where the sidebar is hidden).
- **Tags** on any song (for example Communion, Upbeat, Christmas): add them under the toolbar on a song, then filter the library by one or more tags.
- **Light and dark mode.** Follows the device until the sun/moon button in the header picks one.
- Ships with three public-domain hymns as samples.
- **Chord charts** laid out like a lead sheet: title, key, tempo and time, section labels (Verse, Chorus, Bridge), and chords set over the syllable they land on.
- **Lyrics only** view, for singers and slides.
- **Transpose** to any key, **Nashville numbers**, text size, and a two-column layout on wide screens. A song with no `{key}` gets its key worked out from its chords, so transposing and numbers still work. The editor's **Key** menu moves a whole song to a new key for good.
- **Hideable, resizable song list** on wide screens: the panel button at the left of the toolbar, or Ctrl+\\, hides it; drag its right edge to resize it (double-click the edge to reset).
- **Chart sizing** follows the space it has: the chart gets bigger when the song list is hidden or the window is wide and smaller in a narrow window. A− and A+ adjust it on top of that.
- **Full screen.** The **Full screen** button on a chart (or the F key) shows the chart alone, sized and split into columns so the whole song fits on the screen with no scrolling. Lines are kept whole where possible. In a service's charts, the ‹ and › buttons (or the arrow keys) move through the set. × or Esc leaves full screen. Phones without true full screen (iPhone) fill the browser window instead; turning a phone sideways gives larger text.
- **Autoscroll** on phones and narrow windows: the **Scroll** bar above the bottom tabs starts and pauses it, and − and + set the speed (1 to 15, remembered on the device). Holding a finger on the chart pauses it, and the screen stays on while it scrolls or is full screen, where the device allows it.
- **Editor** with a live preview. Songs are written in [ChordPro](https://www.chordpro.org/) style: `A[G]mazing [G7]grace`. Tempo and time signature have their own fields at the top. It has buttons to insert the chords of the song's key, and converts pasted charts with chord lines above lyric lines.
- **PDF import**, including SongSelect chord chart PDFs. SongSelect draws its lyrics and chords as shapes rather than text, so `js/pdf-import.js` reads each letter by matching its outline against Arial (`js/glyphs.js`). The key is read from the chart's "Key - C" line, or worked out from the chords when the chart has none. The result opens in the editor to check before saving. Scanned or photographed PDFs have no shapes or text to read and are not supported.
- **Works offline** after the first visit.
- **Team sync.** Sign in with Google, or with a sign-in link emailed to you (the person button in the header), to share songs, tags, people and service plans with the team. Changes show up live on every signed-in device, and changes made offline are sent when the connection is back. Admins choose who can sign in, and who can edit, on the **Users** page.

## Sign-in and team sync (Firebase)

Sync uses Firebase on the free Spark plan: Google sign-in and email link (passwordless) sign-in through Firebase Authentication, and Firestore for the shared data. `js/sync.js` does the work and `js/firebase.js` is the Firebase SDK, bundled into the app so it loads offline.

- **Signed out**, the app works as before, from the copy saved on that device.
- **First sign-in on a device**: songs and plans already saved on that device are added to the team library. Records are merged one by one using their `updated` time, so nothing already in the library is lost. The three sample hymns are only added if the team library is empty.
- **Access** is a list of email addresses in Firestore's `users` collection, one document per person (the document ID is the email in lower case), each with `role` (`view` or `edit`) and `admin` (true or false). Admins can always edit, and can add and remove people and flip their access on the **Users** page (person button, then **Manage users**, or `#users`). Someone signed in with an email that isn't on the list keeps using their own device's copy. View-only people can read everything and transpose for themselves, but can't change shared songs or plans.
- **Rules**: `firestore.rules` enforces the same on the server. Paste it into Firebase console, Firestore, **Rules**, and **Publish**, or run `firebase deploy --only firestore:rules`.
- **Email link sign-in**: anyone without a Google account (or who'd rather not use it) types their email in the sign-in panel and gets a link from Firebase. Opening it on the same device signs them in. Opened in a different browser, it asks for the email address once more. The panel also takes the link pasted in, which is the way to finish on an installed phone app (iPhone home screen apps open links in Safari, not in the app). Anyone can ask for a link, but only addresses on the Users list get to the team's songs and plans; everyone else sees "not on the team list", the same as with Google. **Limit:** on Firebase's free Spark plan, the whole project can send only 5 sign-in link emails a day ([Firebase limits](https://firebase.google.com/docs/auth/limits)); after that the app says to try tomorrow or use Google. Adding billing (Blaze plan) raises it to 25,000 a day. Once someone is signed in on a device they stay signed in, so links are mostly needed once per device.
- **Desktop apps (Windows and Mac)**: Google doesn't allow sign-in inside an app window, so the desktop app opens the Belong website in the normal browser to sign in, and the browser hands the sign-in back to the app on this computer. That needs the website (below) to be live. Email link sign-in on the desktop: the app sends the email itself, and the link in it opens the Belong website, which hands it back to the app on this computer the same way (Belong must still be open and waiting, for up to 30 minutes). If the email is opened on another device, the link can be pasted into the app's sign-in panel instead.

**One-time setup** in the [Firebase console](https://console.firebase.google.com/project/belong-worship):

1. **Security**, **Authentication**, **Sign-in method**: Google is enabled, and **Email/Password** is enabled with **Email link (passwordless sign-in)** turned on. Under **Settings**, **Authorized domains**, `zachismith.github.io` is listed (`localhost` is there already).
2. **Databases & Storage**, **Firestore**, **Rules**: paste in `firestore.rules` and click **Publish**.
3. **Firestore**, **Data**: start a collection named `users`. Add a document whose ID is the first admin's Google email in lower case, with fields `email` (string, the same email), `name` (string), `role` (string, `edit`) and `admin` (boolean, `true`). Everyone else can then be added from the app's Users page.

The Firebase web config in `js/sync.js` is public by design; the rules are what protect the data.

**Updating the Firebase SDK**: `cd firebase && npm install && npm run build` rebuilds `js/firebase.js` from the versions pinned in `firebase/package.json`.

**Testing against the Firebase emulators**: run `npx firebase-tools emulators:start --only auth,firestore` in the repo, serve the app, and open `http://localhost:<port>/?emulator`.

## Run it

There is no build step. Serve the folder with any static web server:

```sh
npx serve .
# or
python3 -m http.server 8000
```

Then open the address it prints. Opening `index.html` straight from the file system works too, but offline support and installing need a server (`localhost` counts).

## Desktop apps (Windows and Mac)

Belong can be installed on a Windows PC or a Mac as its own program. Both are on the [latest desktop release](https://github.com/zachismith/Belong-Worship-App/releases/tag/desktop-latest).

### Windows

1. Download [**Belong-Setup.exe**](https://github.com/zachismith/Belong-Worship-App/releases/download/desktop-latest/Belong-Setup.exe).
2. Double-click it. Windows may say "Windows protected your PC" because the installer isn't code-signed: click **More info**, then **Run anyway**.
3. Belong installs for your user account (no admin needed), adds a Belong icon to the Desktop and Start menu, and opens.

Uninstall from Windows Settings, Apps.

### Mac

One download runs natively on Apple Silicon and Intel Macs, on macOS 12 (Monterey) or later.

1. Download [**Belong.dmg**](https://github.com/zachismith/Belong-Worship-App/releases/download/desktop-latest/Belong.dmg) and open it.
2. Drag **Belong** onto the **Applications** folder in the window that appears, then eject the Belong disk.
3. Open Belong from Applications. The first time, macOS says it can't verify Belong, because the app isn't signed with a paid Apple developer account. Click **Done** (not Move to Trash).
4. Open **System Settings**, **Privacy & Security**, scroll down to the message that Belong was blocked, click **Open Anyway**, and confirm with your password or Touch ID. On macOS 14 (Sonoma) or earlier you can instead right-click Belong in Applications, choose **Open**, then **Open** again.

After that Belong opens normally. A new download may ask once more the first time it opens. Closing the window leaves Belong in the Dock, as Mac apps do; quit with **Belong**, **Quit Belong** (⌘Q). To update, download the new Belong.dmg and drag it into Applications again, replacing the old copy. Your songs stay put. Uninstall by dragging Belong from Applications to the Trash.

### Both

The app's files are packaged inside the program, so it runs with no web server. PDF import downloads its PDF reader the first time it is used, so that step needs an internet connection. Google sign-in opens the Belong website in your normal browser and hands the sign-in back to the app (see Sign-in and team sync above).

Both are built by GitHub Actions (`.github/workflows/desktop.yml`) on every change to `main`: Windows on a Windows runner, Mac on a macOS runner as one universal app. To run the desktop app from source: `cd desktop && npm install && npm start`.

## Website (GitHub Pages)

`.github/workflows/pages.yml` publishes the web app to GitHub Pages on every change to `main`, at `https://zachismith.github.io/Belong-Worship-App/`.

One-time setup: in the repo go to **Settings**, **Pages**, and under **Build and deployment** set **Source** to **GitHub Actions**. Then run the workflow from the **Actions** tab (or push to `main`). GitHub Pages on a private repository needs a paid GitHub plan; on the free plan the repository has to be public.

The site also runs the browser half of the desktop apps' Google sign-in.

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
| `js/app.js` | Pages (Home, Songs, Services), service plans, tags, theme, chart rendering, transpose, editor, file import |
| `js/sync.js` | Google sign-in, Firestore sync, the account panel and the admin Users page |
| `js/firebase.js` | The Firebase SDK, bundled by `firebase/` (generated: don't edit) |
| `firestore.rules` | Who can read and write the shared data |
| `firebase/` | Builds `js/firebase.js` |
| `js/pdf-import.js` | PDF to ChordPro conversion |
| `js/glyphs.js` | Sampled Arial letter outlines for reading SongSelect PDFs |
| `sw.js`, `manifest.webmanifest` | Offline cache and install settings |
| `icons/` | App icons made from the Belong logo |
| `desktop/` | Windows and Mac desktop app (Electron): `main.js` opens the app in its own window and runs Google sign-in through the browser; `preload.js` connects the two; `copy-web.js` packages the web files |
| `.github/workflows/desktop.yml` | Builds the Windows installer and the Mac app and publishes them to the latest release |
| `.github/workflows/pages.yml` | Publishes the web app to GitHub Pages |

## Next steps

- App Store and Play Store builds by wrapping this app with Capacitor.

Copyrighted songs (including SongSelect downloads) should stay out of this repository. Use them through the app under your church's CCLI license.
