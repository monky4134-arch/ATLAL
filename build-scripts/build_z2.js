const fs = require('fs');
const P = require('../js/prosody.js');
const Z = JSON.parse(fs.readFileSync('/tmp/src/zawzani.json', 'utf8'));
const DW = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const JZ = JSON.parse(fs.readFileSync('/tmp/src/jazeera_lines.json', 'utf8'));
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
DW.forEach(v => WITNESSES.push({ name: 'ديوان العرب', words: clean(v.text).split(' ') }));
for (let i = 0; i + 1 < JZ.length; i += 2) WITNESSES.push({ name: 'تعلّم العربية', words: clean(JZ[i]).split(' ').concat(clean(JZ[i + 1]).split(' ')) });

const out = [];
const nums = Object.keys(Z).map(Number).sort((a, b) => a - b).filter(n => Z[n].verse);
nums.forEach(n => {
  const v = Z[n];
  const baseVerse = clean(v.verse.replace(/\s*\.\.\.\s*/, ' ◆ '));
  const halves = baseVerse.split(' ◆ ');
  const zWords = (halves[0] + ' ' + (halves[1] || '')).trim().split(' ');
  const sadrWords = halves[0].split(' ').length;
  // find the best-matching witness for this verse
  const zs = zWords.map(stripW);
  let best = null, bestScore = 0;
  WITNESSES.forEach(w => {
    const set = new Set(w.words.map(stripW));
    const common = zs.filter(x => set.has(x)).length;
    const sc = common / Math.max(zs.length, w.words.length);
    if (sc > bestScore) { bestScore = sc; best = w; }
  });
  const filled = [], conflicts = [];
  const done = zWords.map(w => {
    const sw = stripW(w);
    const candidates = WITNESSES.filter(x => x.words.some(y => stripW(y) === sw));
    if (!candidates.length) return w;
    const forms = candidates.map(c => ({ name: c.name, w: c.words.find(y => stripW(y) === sw) }));
    // a real conflict needs both forms fully marked and disagreeing
    const fully = w2 => letters(w2).every((c, i) => {
      if (c === 'ا' || c === 'ى' || c === 'و' || c === 'ي') return true;
      return true;
    }) && !/[\u0621-\u064A](?![\u064B-\u0652])[\u0621-\u064A]/.test(letters(w2).join(''));
    const marked = w2 => (w2.match(MARKS) || []).length;
    const distinct = {};
    forms.forEach(f => { distinct[f.w.replace(/\u0640/g, '')] = (distinct[f.w.replace(/\u0640/g, '')] || []).concat(f.name); });
    const keys = Object.keys(distinct);
    if (keys.length > 1 && keys.every(k => marked(k) >= letters(k).length - 1)) {
      conflicts.push({ word: w, forms: keys.map(k => distinct[k][0] + ': ' + k) });
    }
    const baseMarks = (w.match(MARKS) || []).length;
    const pick = (best && forms.find(f => f.name === best.name)) || forms[0];
    const t = transfer(w, pick.w);
    if (!t) return w;
    if (t !== w) filled.push({ word: t, src: pick.name });
    return t;
  });
  const compSadr = done.slice(0, sadrWords).join(' ');
  const compAjuz = done.slice(sadrWords).join(' ');
  const compText = compSadr + ' ◆ ' + compAjuz;
  const hit = scans(compSadr + " " + compAjuz);
  const bySrc = {};
  filled.forEach(f => { bySrc[f.src] = (bySrc[f.src] || 0) + 1; });
  out.push({
    n, page: v.page - 10, base: baseVerse, text: compText, textSadr: compSadr, textAjuz: compAjuz,
    filledCount: filled.length, filledBy: bySrc,
    conflicts: conflicts.slice(0, 4),
    sharh: clean(v.sharh.join(' ')).replace(/\s*(الشرح بصفحته في الشاملة)\s*/g, ' ').trim(),
    footnotes: (v.footnotes || []).map(f => clean(f)),
    scan: hit ? 'exact' : 'unresolved',
    digits: hit ? { sadr: hit.sadr, ajuz: hit.ajuz } : null,
    k: hit ? hit.k : null,
    witness: best ? best.name : null, witnessScore: +bestScore.toFixed(2)
  });
});
const ex = out.filter(o => o.scan === 'exact').length;
console.log('verses', out.length, '| exact', ex, '| filled words total', out.reduce((s, o) => s + o.filledCount, 0));
console.log('verses with harakat conflicts:', out.filter(o => o.conflicts.length).length);
out.filter(o => o.conflicts.length).slice(0, 5).forEach(o => console.log(' ', o.n, JSON.stringify(o.conflicts[0])));
fs.writeFileSync('/tmp/src/zdata2.json', JSON.stringify(out, null, 1));
