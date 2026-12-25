const fs = require('fs');
const Prosody = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const T = Prosody.METERS.find(m => m.name === 'الطويل');

function clean(s) { return s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim(); }
function pats(slots) { return slots.reduce((a, s) => a.concat(s), []); }
function dist(a, b) {
  const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[n];
}
function bestDist(digits, slots) {
  // min over all foot combinations
  let best = Infinity;
  (function walk(pos, idx) {
    if (idx === slots.length) { best = Math.min(best, Math.abs(digits.length - pos)); return; }
    for (const p of slots[idx]) {
      const seg = digits.substr(pos, p.length);
      const c = dist(seg, p);
      if (pos + p.length <= digits.length + 2) walk(pos + p.length, idx + 1);
    }
  })(0, 0);
  return best;
}
function bestSplit(text) {
  const w = text.split(' ');
  let best = null;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
    const va = Prosody.digitVariants(a), vb = Prosody.digitVariants(b);
    let da = Infinity, db = Infinity, ka = null, kb = null;
    for (const v of va) { const d = bestDist(v.digits, T.sadr); if (d < da) { da = d; ka = v; } }
    for (const v of vb) { const d = bestDist(v.digits, T.ajuz); if (d < db) { db = d; kb = v; } }
    const total = da + db;
    if (!best || total < best.total) best = { i, a, b, va: ka, vb: kb, total, da, db };
  }
  return best;
}
const which = process.argv.slice(2).map(Number);
raw.forEach(v => {
  if (which.length && !which.includes(v.n)) return;
  const t = clean(v.text);
  const b = bestSplit(t);
  console.log(`\n=== ${v.n} (dist ${b.total})  ${t}`);
  console.log('  A:', b.va.digits, b.va.digits.length, b.va.applied.join('+'));
  console.log('  B:', b.vb.digits, b.vb.digits.length, b.vb.applied.join('+'));
  console.log('  notes:', [...b.va.notes, ...b.vb.notes].join(','));
});
