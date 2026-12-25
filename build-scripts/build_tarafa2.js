// Build طرفة's poem data: الزوزني letters, harakat completed only where a witness word has
// the identical letters, meter confirmed only where the digit string fits الطويل's feet.
const fs = require('fs');
const P = require('../js/prosody.js');
const Z = JSON.parse(fs.readFileSync('/tmp/src/tarafa.json', 'utf8'));
const WIT = JSON.parse(fs.readFileSync('/tmp/src/wit_probe.json', 'utf8'));
const TAB = JSON.parse(fs.readFileSync('/tmp/src/tab_t/verses.json', 'utf8'));
const AL = JSON.parse(fs.readFileSync('/tmp/src/tarafa_align.json', 'utf8'));

const T = P.METERS.find(m => m.name === 'الطويل');
const MARKS = /[\u064B-\u0652\u0670]/;
const norm = c => (c === 'أ' || c === 'إ' || c === 'آ' || c === 'ٱ') ? 'ا' : c === 'ى' ? 'ي' : c === 'ة' ? 'ه' : c;
const letters = w => [...w].filter(c => !MARKS.test(c) && c !== '\u0640');
const stripW = w => letters(w).map(norm).join('');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) { function w(pos, i) { if (i === slots.length) return pos === d.length; for (const p of slots[i]) if (d.substr(pos, p.length) === p && w(pos + p.length, i + 1)) return true; return false; } return w(0, 0); }
function scans(text) {
  for (const v of P.digitVariants(text)) {
    const d = v.digits;
    for (let k = 14; k <= d.length - 14; k++) if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) return { k, sadr: close(d.slice(0, k)), ajuz: close(d.slice(k)) };
  }
  return null;
}
function transfer(base, wit) {
  const bl = letters(base);
  if (bl.map(norm).join('') !== stripW(wit)) return null;
  const out = []; let bi = 0;
  for (const ch of wit) {
    if (MARKS.test(ch)) { if (out.length) out[out.length - 1] += ch; continue; }
    if (ch === '\u0640') continue;
    out.push(bl[bi] || ch); bi++;
  }
  return out.join('');
}

const WITNESSES = [];
const findText = frag => (WIT.find(w => w.url.includes(frag)) || {}).text || '';
[['ميزان العرب', 'mizanalarab'], ['مبيان', 'mebiyan'], ['دواوين', 'duaween']].forEach(([name, frag]) => {
  const t = findText(frag);
  if (t) WITNESSES.push({ name, words: clean(t).split(/\s+/) });
});
// التبريزي: the line aligned to each verse
const tabByVerse = {};
AL.pairs.forEach(p => { if (TAB[p.wit]) tabByVerse[p.base] = TAB[p.wit].text; });

const verses = [];
const nums = Object.keys(Z).map(Number).sort((a, b) => a - b).filter(n => Z[n].verse);
nums.forEach(n => {
  const v = Z[n];
  const baseVerse = clean(v.verse.replace(/\s*\.{3,}\s*/, ' ◆ '));
  const halves = baseVerse.split(' ◆ ');
  const zWords = (halves[0] + ' ' + (halves[1] || '')).trim().split(' ').filter(Boolean);
  const sadrWords = halves[0].split(' ').filter(Boolean).length;

  const local = [];
  if (tabByVerse[n]) local.push({ name: 'التبريزي', words: clean(tabByVerse[n]).split(/\s+/) });
  const pools = local.concat(WITNESSES);

  const filled = [], conflicts = [];
  const done = zWords.map(w => {
    const sw = stripW(w);
    const forms = [];
    pools.forEach(p => {
      const hit = p.words.find(y => stripW(y) === sw);
      if (hit) forms.push({ name: p.name, w: hit });
    });
    if (!forms.length) return w;
    const marked = x => (x.match(MARKS) || []).length;
    const distinct = {};
    forms.forEach(f => { const k = f.w.replace(/\u0640/g, ''); (distinct[k] = distinct[k] || []).push(f.name); });
    const keys = Object.keys(distinct);
    if (keys.length > 1 && keys.every(k => marked(k) >= letters(k).length - 1)) {
      conflicts.push({ word: w, forms: keys.map(k => distinct[k][0] + ': ' + k) });
    }
    // prefer the witness that marks the most letters in this word
    forms.sort((a, b) => marked(b.w) - marked(a.w));
    for (const f of forms) {
      const t = transfer(w, f.w);
      if (t && t !== w) { filled.push({ word: t, src: f.name }); return t; }
    }
    return w;
  });

  const compSadr = done.slice(0, sadrWords).join(' ');
  const compAjuz = done.slice(sadrWords).join(' ');
  const hit = scans(compSadr + ' ' + compAjuz);
  const bySrc = {};
  filled.forEach(f => { bySrc[f.src] = (bySrc[f.src] || 0) + 1; });

  verses.push({
    n, page: v.page - 10,
    base: baseVerse,
    text: compSadr + ' ◆ ' + compAjuz,
    sadr: compSadr, ajuz: compAjuz,
    filledCount: filled.length, filledBy: bySrc,
    conflicts: conflicts.slice(0, 4),
    sharh: clean(v.sharh.join(' ')),
    ghareeb: clean(v.ghareeb.join(' ')),
    footnotes: (v.footnotes || []).map(clean),
    scan: hit ? 'exact' : 'unresolved',
    digits: hit || null
  });
});

const ex = verses.filter(o => o.scan === 'exact');
const meters = {};
ex.forEach(o => { meters['الطويل'] = (meters['الطويل'] || 0) + 1; });
console.log('verses', verses.length, '| exact', ex.length, '| filled words', verses.reduce((s, o) => s + o.filledCount, 0));
console.log('verses with any completion:', verses.filter(o => o.filledCount).length);
console.log('verses with harakat conflicts:', verses.filter(o => o.conflicts.length).length);
console.log('exact verses:', ex.map(o => o.n).join(','));
fs.writeFileSync('/tmp/src/tarafa_final.json', JSON.stringify(verses, null, 1));
