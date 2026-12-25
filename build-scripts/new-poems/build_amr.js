// build_amr.js — معلقة عمرو بن كلثوم التغلبي (الوافر، قافية النون)
//
// Pipeline (same editorial methodology as the existing four poems):
//   raw/amr/page-<printed>.txt   verbatim Shamela page texts, شرح المعلقات السبع
//                                للزوزني, shamela.ws book 11253. Printed p.215 is
//                                shamela.ws/book/11253/232 (offset +17, verified
//                                from the search result for ص215); the poem runs
//                                printed pp.215-235, verses ١-١٠٣, and ends at
//                                p.235 (عنترة follows at p.237 per the book index).
//   -> amr.json                  one poem object in the window.POEMS schema.
//
// Rules honoured here:
//   * Verse letters/vocalization exactly as the base edition prints them.
//     No harakat added, no spelling normalized, no spell[] corrections
//     (nothing in the fetched text was a certain orthographic artifact).
//   * sharh = الزوزني's own commentary paragraph(s), verbatim, assembled
//     across page breaks; footnote markers and the footnote block after
//     "---" are dropped (same footnote-lifting regex as build_two_poems.js).
//   * ghareeb = his لغوي paragraph(s) preceding the يقول paragraph, where
//     the edition separates them (طرفة pattern). Where he mixes لغوي and
//     معنى in one block, or gives only a يقول paragraph with لغوي matter
//     inside it, the whole block stays in sharh (لبيد pattern).
//     Verse ٨ is the one reversal: يقول paragraph first, then a لغوي
//     paragraph (المنايا) — split accordingly.
//   * Verses ٧٠ and ٧١ have NO commentary at all in the edition (p.230
//     prints them back to back); sharh is "" — nothing is invented.
//   * gloss pairs are extracted only from his actual glossary wording
//     ("term: meaning" segments in ghareeb, or in sharh where the لغوي
//     matter is mixed into it), with junk terms (يقول/قال/قوله/يقال/ويروى…)
//     filtered out. No meanings are invented.
//   * scan: 'exact' only if Prosody.analyze finds meter الوافر in exact[].
//   * variants vs التبريزي: omitted (see amr-report.md).
//
// Run:  node build_amr.js        (regenerates amr.json from raw/amr/)

const fs = require('fs');
const path = require('path');
const Prosody = require(path.join(__dirname, '..', '..', 'web', 'js', 'prosody.js'));

const RAW = path.join(__dirname, 'raw', 'amr');
const OUT = path.join(__dirname, 'amr.json');
const AR = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => AR.indexOf(c)).join(''), 10);

// Footnote markers print as an Arabic-Indic digit glued to a word
// («عقائل١», «كشحه١») or standing alone after a word («القبض ٣»).
// They belong to the footnote list, not the sentence (build_two_poems.js).
const FN_GLUED = /([\u0621-\u064A\u064B-\u0652])([\u0660-\u0669]+)(?=\s|$|[\u060C.\u061B:\u00BB\u00AB)])/g;
const FN_STANDALONE = /\s[\u0660-\u0669](?=\s|$)/g;
const stripFN = s => (s || '').replace(FN_GLUED, '$1').replace(FN_STANDALONE, '')
  .replace(/\s+/g, ' ').trim();

// ---- parse raw pages -------------------------------------------------------
const files = fs.readdirSync(RAW).filter(f => /^page-\d+\.txt$/.test(f))
  .sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5)));

const verses = [];
let cur = null;
for (const f of files) {
  const page = parseInt(f.slice(5), 10); // printed Shamela page
  const lines = fs.readFileSync(path.join(RAW, f), 'utf8').split('\n');
  let inFootnotes = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (i < 2) continue;                       // URL line + page title line
    if (!l) continue;
    if (l === '---') { inFootnotes = true; continue; }
    if (inFootnotes) continue;                 // footnote block: not sharh
    if (l === '[معلقة عمرو بن كلثوم]') continue;
    const m = l.match(/^([٠-٩]+)-$/);
    if (m) {
      cur = { n: a2i(m[1]), page, sadr: '', ajuz: '', paras: [] };
      verses.push(cur);
      continue;
    }
    if (!cur) throw new Error('text before first verse on ' + f + ': ' + l);
    if (!cur.sadr && l.includes(' ... ')) {
      const [sadr, ajuz] = l.split(' ... ');
      cur.sadr = sadr.trim();
      cur.ajuz = ajuz.trim();
      continue;
    }
    // Commentary paragraph. A paragraph at the top of a page (before the
    // next verse number) belongs to the previous verse: cur persists
    // across pages, so cross-page commentary is assembled in full.
    cur.paras.push(l);
  }
}

// ---- split sharh / ghareeb -------------------------------------------------
function splitParas(paras) {
  if (!paras.length) return { sharh: '', ghareeb: '' }; // ٧٠، ٧١: no commentary
  const idx = paras.findIndex(p => /^(يقول|يمدح الخمر ويقول)/.test(p));
  if (idx > 0) {
    return { ghareeb: paras.slice(0, idx).join(' '), sharh: paras.slice(idx).join(' ') };
  }
  if (idx === 0 && paras.length > 1) {
    // يقول first, لغوي after (verse ٨: المنايا) — only when the trailing
    // paragraph is not itself a يقول continuation.
    const rest = paras.slice(1);
    if (!rest.some(p => /^يقول/.test(p))) {
      return { sharh: paras[0], ghareeb: rest.join(' ') };
    }
  }
  // No يقول paragraph, or لغوي mixed inside the يقول block: whole block
  // is sharh (لبيد pattern); gloss is still extracted from it below.
  return { sharh: paras.join(' '), ghareeb: '' };
}

// ---- gloss extraction ------------------------------------------------------
// Only "term: meaning" segments from الزوزني's own wording. A segment is
// kept only if the term is short, has no reporting verb (قال/يقول/قوله/
// يقال/ويروى/ومنه…), and the meaning is non-trivial.
const TERM_JUNK = /(قال|يقول|تقول|قول|يقال|يروى|ومنه|ومثله|قيل|تعالى|عز وجل)/;
function extractGloss(text) {
  if (!text) return [];
  const out = [];
  const seen = new Set();
  // sentences, then sub-segments where a new "term:" follows a comma
  const sentences = text.split(/(?<=[.؛؟])\s+/);
  const segments = [];
  for (const s of sentences) {
    for (const seg of s.split(/،\s+(?=[\u0621-\u064A][^،:.؛؟]{0,28}:\s)/)) {
      segments.push(seg);
    }
  }
  for (const seg of segments) {
    const m = seg.match(/^([^:]{1,40}):\s*(.+)$/);
    if (!m) continue;
    const term = m[1].trim();
    const meaning = m[2].replace(/[.؛؟]\s*$/, '').trim();
    if (!term || term.split(/\s+/).length > 4) continue;
    if (/[{}[\]٠-٩]/.test(term)) continue;
    if (TERM_JUNK.test(term)) continue;
    if (/^(أي|والمعنى|وتحرير|وفيه|وقد|وما|ثم|وقيل|ومن|فمن|إذا|كما|وهو|وهي|هذا|ذلك)(\s|$)/.test(term)) continue;
    if (meaning.length < 3) continue;
    if (seen.has(term)) continue;
    seen.add(term);
    out.push([term, meaning]);
    if (out.length >= 8) break;
  }
  return out;
}

// ---- assemble --------------------------------------------------------------
const outVerses = verses.map(v => {
  const { sharh, ghareeb } = splitParas(v.paras);
  const cleanSharh = stripFN(sharh);
  const cleanGhareeb = stripFN(ghareeb);
  const gloss = extractGloss(cleanGhareeb || cleanSharh);
  const r = Prosody.analyze(v.sadr + ' ◆ ' + v.ajuz);
  const scan = (r.exact || []).some(e => e.meter === 'الوافر') ? 'exact' : 'unresolved';
  const o = {
    n: v.n,
    page: v.page,
    sadr: v.sadr,
    ajuz: v.ajuz,
    sharh: cleanSharh,
  };
  if (cleanGhareeb) o.ghareeb = cleanGhareeb;
  o.gloss = gloss;
  o.scan = scan;
  o.prov = 'الزوزني، الشاملة، ص' + v.page;
  return o;
});

const exact = outVerses.filter(v => v.scan === 'exact').length;
const poem = {
  id: 'amr',
  meta: {
    title: 'معلقة عمرو بن كلثوم',
    poet: 'عمرو بن كلثوم التغلبي',
    short: 'عمرو بن كلثوم',
    meter: 'الوافر',
    rhyme: 'النون',
    count: outVerses.length,
    base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
    baseNote: 'الحروف والحركات كلها للزوزني. لم تُضف حركة من طبعة أخرى.',
    sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
    exact,
  },
  verses: outVerses,
};

fs.writeFileSync(OUT, JSON.stringify(poem, null, 1) + '\n');
console.log('verses', outVerses.length,
  '| pages', outVerses[0].page + '-' + outVerses[outVerses.length - 1].page,
  '| exact الوافر', exact,
  '| with gloss', outVerses.filter(v => v.gloss.length).length,
  '| with ghareeb', outVerses.filter(v => v.ghareeb).length,
  '| empty sharh', outVerses.filter(v => !v.sharh).map(v => v.n).join(',') || 'none');
