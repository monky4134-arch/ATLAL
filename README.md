# المعلّقات — Jahili poetry PWA

A static, offline-capable web app for the pre-Islamic mu'allaqat: fully vocalized text, per-verse
classical commentary, difficult-word glossary, textual variants between editions, memorization mode,
search, and a prosody analyser that takes any pasted verse.

Four poems are built in: امرؤ القيس (81 verses), طرفة بن العبد (103), زهير بن أبي سلمى (62),
لبيد بن ربيعة (88).

---

## Run it locally

There is **no build step and nothing to install**. It is plain HTML, CSS and JavaScript.

    cd muallaqat
    python3 -m http.server 8000

Then open <http://localhost:8000>.

Any static file server works (`npx serve`, `php -S`, nginx, …). Opening `index.html` straight from
the filesystem with `file://` will **not** work: the service worker and the web app manifest need an
HTTP origin.

**Requirements for the person running it:** a static file server. That is all. Python 3, Node, or any
other server you already have is fine — the app itself has no dependencies.

Node 18+ is needed only if you want to re-run the scripts in `build/` that produced the poem data.

---

## Deploy to Cloudflare Pages

The site is fully static; the output directory is the project root and there is no build command.

**From the dashboard**

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Name the project, then drag the whole `muallaqat` folder into the uploader.
3. Deploy. You get `https://<project>.pages.dev`.

**From the command line**

    npx wrangler pages deploy . --project-name=muallaqat

`wrangler` will ask you to log in the first time.

**Settings that matter**

- Build command: *(none)*
- Build output directory: `/` (the project root)
- HTTPS: required. The service worker, the install prompt and offline mode only work on HTTPS
  (or on `localhost`). `*.pages.dev` is HTTPS by default.

**After deploying, bump the cache version** in `sw.js` (`const CACHE = 'muallaqat-vN'`) whenever you
change any asset, otherwise returning visitors keep the old cached files.

---

## What is in the folder

    index.html              app shell
    manifest.webmanifest    PWA manifest (name, icons, theme)
    sw.js                   service worker: pre-caches every asset for offline use
    css/app.css             all styles (Arabic RTL, parchment "A" direction)
    js/data.js              the poem data for all four poems  ← the content
    js/prosody.js           prosody engine (الخليل: أسباب/أوتاد/تفعيلات/زحافات, 16 metres)
    js/app.js               reader, index, search, memorization, prosody screen
    fonts/                  Scheherazade New (body), Amiri, Aref Ruqaa, Noto Kufi, Kufam, …
    icons/                  app icons (192, 512, maskable 512)
    NOTES.md                the working log in Arabic: what was decided and why
    build/                  the Node scripts that built js/data.js from the source editions

---

## The data

`js/data.js` assigns `window.POEMS`: an array of poems.

    { id, meta: { title, poet, meter, count, base, exact, … }, verses: [ … ] }

Each verse:

    {
      n,             // verse number in the base edition
      page,          // printed page of the base edition
      sadr, ajuz,    // the two hemistichs, letters as the base edition prints them
      sharh,         // الزوزني's commentary for this verse
      ghareeb,       // الزوزني's glossary paragraph
      gloss,         // [term, meaning] pairs extracted from it
      scan,          // 'exact' = the metre was confirmed for this verse; 'unresolved' = it was not
      prov,          // visible provenance line: edition + printed page
      variants,      // textual differences, quoted from both editions with التبريزي's page
      borrowed       // only where a page is missing from the base copy (طرفة 21 and 22)
    }

### Editorial rules the data follows

- **One pinned base edition**: شرح المعلقات السبع للزوزني, the Shamela digital copy. Its letters are
  never changed and its vocalization is never overwritten.
- **No harakat are added from another edition** in طرفة, زهير or لبيد. (امرؤ القيس was completed from
  vocalized witnesses that agreed with each other; that completion is disclosed on every verse it
  touches.)
- **Variants are shown, never adjudicated**: the base reading stays in the text, the other reading is
  quoted beside it with its page.
- **The metre is a bonus, not a claim**: `scan: 'exact'` means the verse's own vocalization fits one
  metre with nothing left unmarked. Everything else is shown without a metre at all.
- **A missing page is declared, not filled silently**: طرفة's verses 21–22 are absent from the base
  copy (the digital edition repeats one page in place of another); they are printed from التبريزي and
  labelled on the verse.

### Rebuilding the data

`build/` holds the pipeline. The scripts read the scraped page text from paths under `/tmp/src`,
which is **not** included here (those are the raw downloaded pages of the two editions). The scripts
document exactly how each field was produced and are kept for that reason; they are not needed to run
or deploy the app.

---

## Known gaps

- The install prompt and offline mode have **not** been verified on a real phone yet. They need one
  real cold-reopen test on a hosted HTTPS address before anyone claims they work.
- `manifest.webmanifest` still carries the first poem's name and description (the app itself is
  multi-poem).
- Meter coverage is partial by design: 23/81, 15/103, 7/62, 18/88 confirmed. The rest is unmarked
  rather than guessed.

---

## Fonts

Scheherazade New, Amiri, Aref Ruqaa, Noto Kufi Arabic, Kufam, Reem Kufi and El Messiri, all under the
SIL Open Font License.
