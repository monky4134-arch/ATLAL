const fs = require('fs');
const Prosody = require('../js/prosody.js');

const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const TAWIL = Prosody.METERS.find(m => m.name === 'الطويل');

function clean(s) {
  return s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
}
function matchAny(digits, slots) {
  function walk(pos, idx) {
    if (idx === slots.length) return pos === digits.length;
    for (const pat of slots[idx]) {
      if (digits.substr(pos, pat.length) === pat && walk(pos + pat.length, idx + 1)) return true;
    }
    return false;
  }
  return walk(0, 0);
}
function splitMatch(text, slots) {
  for (const v of Prosody.digitVariants(text)) {
    if (matchAny(v.digits, slots)) return v;
  }
  return null;
}

const out = [];
let ok = 0; const fails = [];
raw.forEach(v => {
  const text = clean(v.text);
  const words = text.split(' ');
  let found = null;
  for (let i = 1; i < words.length && !found; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const va = splitMatch(a, TAWIL.sadr);
    if (!va) continue;
    const vb = splitMatch(b, TAWIL.ajuz);
    if (!vb) continue;
    found = { a, b, va, vb };
  }
  if (found) {
    ok++;
    out.push({ n: v.n, sadr: found.a, ajuz: found.b, sadrD: found.va.digits, ajuzD: found.vb.digits,
               applied: [...found.va.applied, ...found.vb.applied], notes: [...found.va.notes, ...found.vb.notes], blocks: v.blocks });
  } else {
    fails.push(v.n);
    out.push({ n: v.n, sadr: null, full: text, blocks: v.blocks });
  }
});
console.log('split ok', ok, '/', raw.length, 'fail:', fails.join(','));
out.filter(o => o.sadr).slice(0, 4).forEach(o => console.log(o.n, o.sadrD, '|', o.ajuzD, o.applied.length ? '[' + o.applied.join('+') + ']' : ''));
if (fails.length) {
  const f = out.find(o => o.n === fails[0]);
  console.log('FIRST FAIL', f.n, f.full);
  const words = f.full.split(' ');
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const da = Prosody.toDigits(a).digits, db = Prosody.toDigits(b).digits;
    console.log('  boundary', i, da.length, matchAny(da, TAWIL.sadr), db.length, matchAny(db, TAWIL.ajuz));
  }
  console.log('  notes', Prosody.toDigits(f.full).notes);
}
fs.writeFileSync('/tmp/src/verses_split.json', JSON.stringify(out, null, 1));
