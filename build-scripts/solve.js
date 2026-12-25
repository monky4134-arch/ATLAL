const fs = require('fs');
const Prosody = require('../js/prosody.js');

const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const T = Prosody.METERS.find(m => m.name === 'الطويل');
const FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SUKUN = '\u0652';
const SHORT = [FATHA, DAMMA, KASRA];

const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
function matchAny(d, slots) {
  function walk(pos, idx) {
    if (idx === slots.length) return pos === d.length;
    for (const pat of slots[idx]) if (d.substr(pos, pat.length) === pat && walk(pos + pat.length, idx + 1)) return true;
    return false;
  }
  return walk(0, 0);
}
const closeHalf = s => (s.endsWith('1') ? s + '0' : s);

function testFull(digits) {
  // find a split of the digit string into صدر + عجز
  for (let k = 14; k <= digits.length - 14; k++) {
    const a = closeHalf(digits.slice(0, k));
    const b = closeHalf(digits.slice(k));
    if (matchAny(a, T.sadr) && matchAny(b, T.ajuz)) return { k, a, b };
  }
  return null;
}
function digitVariantsOf(text) { return Prosody.digitVariants(text); }

function markRepairs(text) {
  const out = [], chars = text.split('');
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (SHORT.includes(c)) out.push({ i, repl: SUKUN, desc: `تسكين ${chars[i - 1]}` });
    else if (c === SUKUN) for (const s of SHORT) out.push({ i, repl: s, desc: `تحريك ${chars[i - 1]}` });
  }
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (!/[\u0621-\u063A\u0641-\u064A]/.test(c)) continue;
    const next = chars[i + 1];
    if (next && /[\u064B-\u0652]/.test(next)) continue;
    out.push({ i: i + 1, repl: SUKUN, insert: true, desc: `تسكين ${c}` });
  }
  return out;
}
function applyRepairs(text, repairs) {
  let t = text, shift = 0;
  for (const r of repairs.slice().sort((a, b) => a.i - b.i)) {
    const pos = r.i + shift;
    if (r.insert) { t = t.slice(0, pos) + r.repl + t.slice(pos); shift += 1; }
    else t = t.slice(0, pos) + r.repl + t.slice(pos + 1);
  }
  return t;
}
function tryText(text) {
  for (const v of digitVariantsOf(text)) {
    const hit = testFull(v.digits);
    if (hit) return { v, hit, text, repairs: [] };
  }
  return null;
}
function solve(text) {
  const direct = tryText(text);
  if (direct) return direct;
  const reps = markRepairs(text);
  for (const r of reps) {
    const t2 = applyRepairs(text, [r]);
    const h = tryText(t2);
    if (h) return { ...h, repairs: [r] };
  }
  let n = 0;
  for (let a = 0; a < reps.length && n < 40000; a++)
    for (let b = a + 1; b < reps.length && n < 40000; b++, n++) {
      const t2 = applyRepairs(text, [reps[a], reps[b]]);
      const h = tryText(t2);
      if (h) return { ...h, repairs: [reps[a], reps[b]] };
    }
  return null;
}

const out = []; let ok = 0, rep = 0; const fails = [];
raw.forEach(v => {
  const text = clean(v.text);
  const s = solve(text);
  if (s) {
    ok++; if (s.repairs.length) rep++;
    out.push({ n: v.n, text: s.text, sadrD: s.hit.a, ajuzD: s.hit.b, split: s.hit.k,
      applied: s.v.applied, repairs: s.repairs.map(r => r.desc), blocks: v.blocks });
  } else { fails.push(v.n); out.push({ n: v.n, text, sadrD: null, blocks: v.blocks }); }
});
console.log('ok', ok, '/', raw.length, '| repairs', rep, '| fail', fails.length, ':', fails.join(','));
fs.writeFileSync('/tmp/src/verses_split.json', JSON.stringify(out, null, 1));
