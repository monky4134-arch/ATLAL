const fs = require('fs');
const P = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) {
  function walk(pos, i) {
    if (i === slots.length) return pos === d.length;
    for (const pat of slots[i]) if (d.substr(pos, pat.length) === pat && walk(pos + pat.length, i + 1)) return true;
    return false;
  }
  return walk(0, 0);
}
const out = []; let ok = 0;
raw.forEach(v => {
  const text = clean(v.text);
  let hit = null, used = null;
  for (const varnt of P.digitVariants(text)) {
    const d = varnt.digits;
    for (let k = 14; k <= d.length - 14 && !hit; k++) {
      if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) {
        hit = { k, sadr: close(d.slice(0, k)), ajuz: close(d.slice(k)) }; used = varnt;
      }
    }
    if (hit) break;
  }
  if (hit) { ok++; out.push({ n: v.n, text, status: 'exact', ...hit, applied: used.applied }); }
  else {
    // diagnose: best split by minimal edit distance on each half
    const d = P.toDigits(text).digits;
    let best = null;
    for (let k = 14; k <= d.length - 14; k++) {
      const a = close(d.slice(0, k)), b = close(d.slice(k));
      const da = Math.abs(a.length - 22), db = Math.abs(b.length - 22);
      if (!best || da + db < best.cost) best = { k, cost: da + db, a, b };
    }
    out.push({ n: v.n, text, status: 'unresolved', digits: d, best });
  }
});
console.log('exact', ok, '/', raw.length, '| unresolved', raw.length - ok);
out.filter(o => o.status === 'unresolved').slice(0, 10).forEach(o => {
  console.log(o.n, 'len', o.digits.length, '|', o.digits);
  console.log('   ', o.text);
});
fs.writeFileSync('/tmp/src/scan.json', JSON.stringify(out, null, 1));
