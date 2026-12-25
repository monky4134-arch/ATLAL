// Build معلقة عنترة بن شداد data for «أطلال» from the raw Shamela page texts.
//
// Source (pinned base edition): شرح المعلقات السبع للزوزني, Shamela book 11253,
// printed pages 245-265 (https://shamela.ws/book/11253/268 .. /288).
// Raw fetched page texts live in raw/antara/page-<printedPage>.txt, verbatim,
// one file per Shamela page, so every field below is auditable against them.
//
// Editorial rules (same methodology as the existing four poems):
//  - Verse letters and vocalization exactly as the base edition prints them.
//    No harakat added from another edition, no spelling normalization.
//  - sharh  = الزوزني's own المعنى paragraph(s) for the verse, verbatim
//             (wrapped lines joined, footnote markers and page furniture dropped).
//  - ghareeb= his لغوي paragraph(s) where the edition separates them, i.e. the
//             paragraph(s) before the first paragraph containing «يقول:».
//             Where he mixes glossary and meaning in one block, the whole block
//             goes in sharh and gloss is extracted only where cleanly separable.
//  - gloss  = [term, meaning] pairs extracted only from his actual glossary
//             text (colon segments); never invented.
//  - prov/page = the Shamela printed page where the verse itself appears.
//  - scan   = 'exact' only if Prosody.analyze(sadr + ' ◆ ' + ajuz) returns an
//             exact entry with meter === 'الكامل'; otherwise 'unresolved'.
//  - variants vs التبريزي: omitted (not fetched/verified; see antara-report.md).
//
// Known edition artifact: on ص250 the verse after ١٩ is marked «٣٠-» in the
// edition (then ٢١ follows, and the real ٣٠ appears on ص253). It is numbered
// 20 here to keep the sequence, and the printed marker is disclosed in the
// verse's `note` field. No other numbering change is made.
//
// Usage:  node build_antara.js              -> writes antara.json (strict:
//                                               refuses if any page 245-265
//                                               is missing from raw/antara/)
//         node build_antara.js --allow-partial [--out <path>]
//                                               -> build from whatever raw
//                                               pages exist (pipeline testing)
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const RAW_DIR = path.join(HERE, 'raw', 'antara');
const Prosody = require(path.join(HERE, '..', '..', 'web', 'js', 'prosody.js'));

const FIRST_PAGE = 245;
const LAST_PAGE = 265; // last verse (إن يفعلا فلقد تركت أباهما) is on ص265
const METER = 'الكامل';

const args = process.argv.slice(2);
const allowPartial = args.includes('--allow-partial');
const outIdx = args.indexOf('--out');
const OUT = outIdx >= 0 ? args[outIdx + 1] : path.join(HERE, 'antara.json');

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => AR_DIGITS.indexOf(c)).join(''), 10);
const clean = s => s.replace(/\s+/g, ' ').trim();
// Drop footnote markers: an Arabic-Indic digit glued to a word (e.g. اللأمة١).
// Qur'an citation numbers are preceded by a space/colon and are kept.
const dropFootnoteMarkers = s =>
  s.replace(/(?<=[\u0621-\u064A\u064B-\u0652])[١٢٣](?=[\s،.؛:؟!]|$)/g, '');

// Documented numbering correction (see header). Key: page:printedMarker:afterN
const NUMBERING_FIXES = {
  '250:30:after19': {
    n: 20,
    note: 'رقم البيت في طبعة الشاملة ص250 مطبوع «٣٠-» بعد البيت ١٩ وقبل ٢١، والبيت ٣٠ الحقيقي يأتي في ص253؛ أُثبت هنا برقمه في التسلسل (20) ولم يُغيَّر حرف من نصّه.'
  }
};

/* ---------------- parse raw pages into verses ---------------- */
function parseRaw() {
  const files = fs.readdirSync(RAW_DIR)
    .filter(f => /^page-\d+\.txt$/.test(f))
    .sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));
  const pagesPresent = files.map(f => parseInt(f.slice(5)));
  const verses = [];
  let cur = null; // {printedN, n, page, verseLine, paras:[], note?}

  const startVerse = (printedN, page) => {
    const prevN = verses.length ? verses[verses.length - 1].n : 0;
    const fix = NUMBERING_FIXES[page + ':' + printedN + ':after' + prevN];
    cur = {
      printedN,
      n: fix ? fix.n : printedN,
      note: fix ? fix.note : undefined,
      page: null, // set when the verse line itself is seen
      markerPage: page,
      verseLine: '',
      paras: []
    };
    verses.push(cur);
  };

  for (const f of files) {
    const page = parseInt(f.slice(5));
    let text = fs.readFileSync(path.join(RAW_DIR, f), 'utf8');
    // Drop page furniture: title line, URL line, poem heading, footnote block.
    text = text.split('\n').filter(l =>
      !l.startsWith('# ') &&
      !/^https?:\/\//.test(l.trim()) &&
      l.trim() !== '[معلقة عنترة بن شداد]'
    ).join('\n');
    const footIdx = text.indexOf('\n---');
    if (footIdx >= 0) text = text.slice(0, footIdx);

    const paras = text.split(/\n\s*\n/).map(p => clean(p)).filter(Boolean);
    for (let para of paras) {
      // Inline verse marker at the end of a commentary paragraph,
      // e.g. «... ثم عاد إلى النسيب فقال: ٣٠-» (ص250), «فقال: ٢٥-» (ص252).
      const inline = para.match(/^(.*\S)\s+([٠-٩]+)-$/);
      const lone = para.match(/^([٠-٩]+)-$/);
      if (lone) { startVerse(a2i(lone[1]), page); continue; }
      if (inline && cur && cur.verseLine) {
        cur.paras.push(inline[1]);
        startVerse(a2i(inline[2]), page);
        continue;
      }
      if (!cur) continue; // front matter before verse 1
      if (!cur.verseLine && para.includes(' ... ')) {
        cur.verseLine = para;
        cur.page = page;
        continue;
      }
      cur.paras.push(para);
    }
  }
  return { verses, pagesPresent };
}

/* ---------------- sharh / ghareeb split ---------------- */
// ghareeb = paragraph(s) before the first paragraph containing «يقول:»;
// sharh = that paragraph onward. If the first paragraph already mixes
// glossary and meaning (contains يقول:), the whole commentary is sharh.
// If there is no يقول: at all, the whole commentary is sharh.
function splitCommentary(paras) {
  const idx = paras.findIndex(p => /(^|\s)يقول[:\s]/.test(p));
  let ghareeb = '', sharh = '';
  if (idx > 0) {
    ghareeb = clean(paras.slice(0, idx).join(' '));
    sharh = clean(paras.slice(idx).join(' '));
  } else {
    sharh = clean(paras.join(' '));
  }
  return { ghareeb: dropFootnoteMarkers(ghareeb), sharh: dropFootnoteMarkers(sharh) };
}

/* ---------------- gloss extraction ---------------- */
// Colon segments from الزوزني's own glossary text only. Adapted from the
// original build_poem.js gloss() with the gloss_clean.js stop-list.
const GLOSS_STOP = /^(قيل|وقيل|يقول|قال|وقال|يقال|كما يقال|ويروى|قوله|وقوله|ومنه|ومثله|أراد|وتقدير|وتحرير|المعنى|والمعنى|ثم|أي|تقديره|الواو|الفاء|الباء)/;
function cleanMeaning(s) {
  return dropFootnoteMarkers(clean(s))
    .replace(/\s*،?\s*كما قال.*$/, '')
    .replace(/\s*،?\s*وقد سبق القول.*$/, '')
    .replace(/\s*،\s*قوله:.*$/, '')
    .trim();
}
function extractGloss(ghareeb, sharh) {
  // Prefer the separated glossary; fall back to the pre-«يقول:» part of a
  // mixed sharh, plus any clean colon segments elsewhere in it.
  const source = ghareeb || sharh;
  const segs = source.split(/[؛.؟]/);
  const out = [];
  for (const s of segs) {
    const m = s.match(/^\s*([\u0621-\u064A\u064B-\u0652\s،]{2,32}?)\s*:\s*(.{2,150})$/);
    if (!m) continue;
    const term = clean(m[1]).replace(/،$/, '').trim();
    const meaning = cleanMeaning(m[2]);
    if (!term || term.split(' ').length > 4) continue;
    if (GLOSS_STOP.test(term)) continue;
    if (/قول|يروى|تعالى/.test(term)) continue;
    if (meaning.startsWith('يقول')) continue;
    if (out.some(o => o[0] === term)) continue;
    out.push([term, meaning]);
    if (out.length >= 6) break;
  }
  if (!out.length) {
    // Secondary pass, only where the primary extraction found nothing:
    // a clean «term: meaning» tail inside a longer glossary sentence
    // (e.g. «... حسن القيام عليه، القسامة: الحسن والصباحة» ص249).
    const all = (ghareeb + ' ' + sharh);
    const re = /([\u0621-\u064A\u064B-\u0652]+(?: [\u0621-\u064A\u064B-\u0652]+){0,3})\s*:\s*([^؛.؟]{2,120})/g;
    let m;
    while ((m = re.exec(all)) && out.length < 6) {
      const term = clean(m[1]);
      const meaning = cleanMeaning(m[2]);
      if (GLOSS_STOP.test(term) || /قول|يروى|تعالى/.test(term) || meaning.includes(':')) {
        re.lastIndex = m.index + m[1].length; continue;
      }
      if (!meaning || meaning.startsWith('يقول') || meaning.startsWith('[')) continue;
      if (out.some(o => o[0] === term)) continue;
      out.push([term, meaning]);
    }
  }
  return out;
}

/* ---------------- build ---------------- */
function build() {
  const { verses: rawVerses, pagesPresent } = parseRaw();
  const missingPages = [];
  for (let p = FIRST_PAGE; p <= LAST_PAGE; p++)
    if (!pagesPresent.includes(p)) missingPages.push(p);
  if (missingPages.length && !allowPartial) {
    console.error('REFUSING to write antara.json: raw pages missing: ' +
      missingPages.join(', ') + ' (expected ص' + FIRST_PAGE + '-ص' + LAST_PAGE +
      ' in raw/antara/). Fetch them first, or use --allow-partial for a test build.');
    process.exit(1);
  }
  if (missingPages.length)
    console.error('WARNING --allow-partial: missing raw pages ' + missingPages.join(', '));

  const verses = rawVerses.map(v => {
    const halves = v.verseLine.split(' ... ');
    const sadr = clean(halves[0] || '');
    const ajuz = clean(halves.slice(1).join(' ... '));
    const { ghareeb, sharh } = splitCommentary(v.paras);
    const gloss = extractGloss(ghareeb, sharh);
    const r = Prosody.analyze(sadr + ' ◆ ' + ajuz);
    const scan = (r.exact || []).some(e => e.meter === METER) ? 'exact' : 'unresolved';
    const out = {
      n: v.n,
      page: v.page,
      sadr, ajuz,
      sharh,
      ...(ghareeb ? { ghareeb } : {}),
      gloss,
      scan,
      prov: 'الزوزني، الشاملة، ص' + v.page,
      ...(v.note ? { note: v.note } : {})
    };
    return out;
  });

  const exact = verses.filter(v => v.scan === 'exact').length;
  const poem = {
    id: 'antara',
    meta: {
      title: 'معلقة عنترة بن شداد',
      poet: 'عنترة بن شداد العبسي',
      short: 'عنترة',
      meter: METER,
      rhyme: 'الميم',
      count: verses.length,
      base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
      baseNote: 'الحروف والحركات كلها للزوزني. لم تُضف حركة من طبعة أخرى.',
      sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
      exact
    },
    verses
  };

  /* validation */
  const problems = [];
  const seen = new Set();
  verses.forEach((v, i) => {
    if (v.n !== i + 1) problems.push('verse at index ' + i + ' has n=' + v.n + ', expected ' + (i + 1));
    if (seen.has(v.n)) problems.push('duplicate n=' + v.n);
    seen.add(v.n);
    for (const k of ['n', 'page', 'sadr', 'ajuz', 'sharh', 'prov', 'scan'])
      if (v[k] === undefined || v[k] === '' || v[k] === null)
        problems.push('verse ' + v.n + ' missing ' + k);
    if (!['exact', 'unresolved'].includes(v.scan))
      problems.push('verse ' + v.n + ' bad scan ' + v.scan);
    (v.gloss || []).forEach(g => {
      if (!Array.isArray(g) || g.length !== 2 || typeof g[0] !== 'string' || typeof g[1] !== 'string')
        problems.push('verse ' + v.n + ' bad gloss pair ' + JSON.stringify(g));
    });
  });
  if (poem.meta.exact !== exact) problems.push('meta.exact mismatch');
  if (poem.meta.count !== verses.length) problems.push('meta.count mismatch');
  if (problems.length) {
    console.error('VALIDATION FAILED:\n' + problems.join('\n'));
    process.exit(1);
  }

  fs.writeFileSync(OUT, JSON.stringify(poem, null, 1) + '\n');
  console.log('antara | verses', verses.length,
    '| pages', verses[0].page + '-' + verses[verses.length - 1].page,
    '| exact', exact,
    '| sharh', verses.filter(v => v.sharh).length,
    '| ghareeb', verses.filter(v => v.ghareeb).length,
    '| gloss', verses.filter(v => v.gloss.length).length,
    '| gloss pairs', verses.reduce((a, v) => a + v.gloss.length, 0),
    '| wrote', OUT);
}

build();
