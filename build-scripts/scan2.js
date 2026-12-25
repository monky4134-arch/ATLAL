const fs = require('fs');
const P = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
function match(d, slots) {
  function walk(pos, i) {
    if (i === slots.length) return pos === d.length;
    for (const pat of slots[i]) if (d.substr(pos, pat.length) === pat && walk(pos + pat.length, i + 1)) return true;
    return false;
  }
  return walk(0, 0);
}
function scanText(text) {
  for (const varnt of P.digitVariants(text)) {
    const d = varnt.digits;
    for (let k = 14; k <= d.length - 14; k++) {
      if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz))
        return { k, sadr: close(d.slice(0, k)), ajuz: close(d.slice(k)), applied: varnt.applied, digits: d };
    }
  }
  return null;
}
// Johnson words for verification of restored boundaries
const johnson = fs.readFileSync('/tmp/src/primary.txt','utf8').split('\n')
  .map(l => l.trim()).filter(l => /^\d+\s/.test(l) && l.includes('◆'))
  .map(l => strip(l.replace(/^\d+\s+/, '').replace('◆',' ')));
const jw = new Set();
johnson.forEach(s => s.split(/\s+/).forEach(w => { if (w.length > 1) jw.add(w); }));

function spaceCandidates(text) {
  const out = [];
  const words = text.split(' ');
  words.forEach((w, wi) => {
    for (let i = 2; i < w.length - 2; i++) {
      const c = w[i];
      if ('وفبلك'.indexOf(c) < 0) continue;
      const prev = w[i - 1];
      if (!/[\u0621-\u064A]/.test(prev)) continue;
      const left = w.slice(0, i), right = w.slice(i);
      if (right.length < 3 || left.length < 3) continue;
      const l = strip(left), r = strip(right);
      out.push({ wi, i, text: words.slice(0, wi).join(' ') + ' ' + left + ' ' + right + ' ' + words.slice(wi + 1).join(' '), l, r, verified: jw.has(r) || jw.has(l) });
    }
  });
  return out;
}

const out = []; let ok = 0, fixed = 0; const unresolved = [];
raw.forEach(v => {
  const text = clean(v.text);
  let hit = scanText(text);
  if (hit) { ok++; out.push({ n: v.n, text, status: 'exact', fixes: [], ...hit }); return; }
  // try restoring lost word boundaries (max 2), preferring ones Johnson confirms
  const cands = spaceCandidates(text).sort((a, b) => (b.verified ? 1 : 0) - (a.verified ? 1 : 0));
  let best = null;
  for (const c of cands) {
    const h = scanText(c.text);
    if (h) { best = { text: c.text, hit: h, fix: c }; break; }
  }
  if (!best) {
    for (const c of cands) {
      for (const c2 of spaceCandidates(c.text)) {
        const h = scanText(c2.text);
        if (h) { best = { text: c2.text, hit: h, fix: c2 }; break; }
      }
      if (best) break;
    }
  }
  if (best) {
    ok++; fixed++;
    out.push({ n: v.n, text: best.text, original: text, status: 'exact-after-space', fixes: [best.fix.l + '|' + best.fix.r], verified: best.fix.verified, ...best.hit });
  } else {
    unresolved.push(v.n);
    out.push({ n: v.n, text, status: 'unresolved' });
  }
});
console.log('exact', ok, '(of which boundary-restored:', fixed, ') | unresolved', unresolved.length, ':', unresolved.join(','));
out.filter(o => o.status === 'exact-after-space').slice(0, 12).forEach(o => console.log(' ', o.n, o.fixes.join(','), o.verified ? '✓johnson' : ''));
fs.writeFileSync('/tmp/src/scan2.json', JSON.stringify(out, null, 1));
