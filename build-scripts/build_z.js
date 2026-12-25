const fs = require('fs');
const P = require('../js/prosody.js');
const Z = JSON.parse(fs.readFileSync('/tmp/src/zawzani.json', 'utf8'));
const DW = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const JZ = JSON.parse(fs.readFileSync('/tmp/src/jazeera_lines.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');
const MARKS = /[\u064B-\u0652\u0670]/;
const norm = c => c === 'أ' || c === 'إ' || c === 'آ' || c === 'ٱ' ? 'ا' : c === 'ى' ? 'ي' : c === 'ة' ? 'ه' : c;
const letters = w => [...w].filter(c => !MARKS.test(c) && c !== '\u0640');
const stripW = w => letters(w).map(norm).join('');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) { function w(pos, i) { if (i === slots.length) return pos === d.length; for (const p of slots[i]) if (d.substr(pos, p.length) === p && w(pos + p.length, i + 1)) return true; return false; } return w(0, 0); }
function scans(text) {
  for (const v of P.digitVariants(text)) {
    const d = v.digits;
    for (let k = 14; k <= d.length - 14; k++) if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) return { k, sadr: close(d.slice(0, k)), ajuz: close(d.slice(k)), notes: v.notes };
  }
  return null;
}
// transfer marks from witness word onto base word when the letters agree
function transfer(base, wit) {
  const bl = [...base].filter(c => !MARKS.test(c) && c !== '\u0640');
  const blN = bl.map(norm).join('');
  const wl = stripW(wit);
  if (blN !== wl) return null;
  // rebuild: walk witness chars, emit base letters with witness marks
  const out = []; let bi = 0;
  for (const ch of wit) {
    if (MARKS.test(ch)) { if (out.length) out[out.length - 1] += ch; continue; }
    if (ch === '\u0640') continue;
    out.push(bl[bi] || ch); bi++;
  }
  return out.join('');
}
function bestWitness(zWords) {
  const zs = zWords.map(stripW);
  let best = null, bestScore = 0;
  const cands = [];
  DW.forEach(v => cands.push(clean(v.text).split(' ')));
  for (let i = 0; i + 1 < JZ.length; i += 2) cands.push(clean(JZ[i]).split(' ').concat(clean(JZ[i + 1]).split(' ')));
  cands.forEach(ws => {
    const set = new Set(ws.map(stripW));
    const common = zs.filter(w => set.has(w)).length;
    const score = common / Math.max(zs.length, ws.length);
    if (score > bestScore) { bestScore = score; best = ws; }
  });
  return { words: best || [], score: bestScore };
}
const out = [];
const nums = Object.keys(Z).map(Number).sort((a, b) => a - b).filter(n => Z[n].verse);
nums.forEach(n => {
  const v = Z[n];
  const baseVerse = clean(v.verse.replace(/\s*\.\.\.\s*/, ' ◆ '));
  const [bSadr, bAjuz] = baseVerse.split(' ◆ ').map(s => (s || '').trim());
  const zWords = baseVerse.replace(' ◆ ', ' ').split(' ');
  const wit = bestWitness(zWords);
  let completed = [], missingMarks = 0, variants = [];
  zWords.forEach(w => {
    const sw = stripW(w);
    const wm = wit.words.find(x => stripW(x) === sw);
    if (wm) { const t = transfer(w, wm); if (t && t !== w) { completed.push(t); return; } completed.push(w); return; }
    completed.push(w);
  });
  const compText = completed.join(' ');
  const hit = scans(compText);
  const hitBase = scans(baseVerse);
  out.push({
    n, page: v.page - 10,
    base: baseVerse,
    text: compText,
    witnessScore: +wit.score.toFixed(2),
    sharh: clean(v.sharh.join(' ')).replace(/\s*(الشرح بصفحته في الشاملة)\s*/g, ' ').trim(),
    footnotes: (v.footnotes || []).map(f => clean(f)),
    scan: hit ? 'exact' : 'unresolved',
    digits: hit ? { sadr: hit.sadr, ajuz: hit.ajuz } : null,
    baseScan: hitBase ? 'exact' : 'unresolved',
    k: hit ? hit.k : null
  });
});
const ex = out.filter(o => o.scan === 'exact').length;
console.log('verses', out.length, '| scan on completed text:', ex, '| scan on untouched base:', out.filter(o => o.baseScan === 'exact').length);
out.slice(0, 4).forEach(o => console.log(o.n, 'ص' + o.page, o.scan, '|', o.text.slice(0, 80)));
fs.writeFileSync('/tmp/src/zdata.json', JSON.stringify(out, null, 1));
