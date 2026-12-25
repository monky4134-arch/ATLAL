// Third witness pass: Tabrizi's Sharh al-Qasa'id al-Ashr carries a vocalized text.
// For words our base edition left completely unmarked, take the marks from Tabrizi's
// line for the same verse — same letters, marks copied positionally, nothing invented.
// Then rescan with build_z2's own scanner and report every verse whose status changes.
//   node witness_tabrizi.js        (report only)
//   node witness_tabrizi.js --write
const fs = require('fs');
const path = require('path');
const WRITE = process.argv.includes('--write');

const src = fs.readFileSync(path.join(__dirname, 'build_z2.js'), 'utf8');
const header = src.slice(0, src.indexOf('function transfer('));
const mod = { exports: {} };
new Function('require', 'module', 'exports', '__dirname', header + '\nmodule.exports={scans,letters,norm,stripW,MARKS,close,match,T};')(require, mod, mod.exports, __dirname);
const { scans, letters, norm, stripW, MARKS } = mod.exports;

const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const TB = JSON.parse(fs.readFileSync('/tmp/src/tabrizi_verses.json', 'utf8'));

const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A\s]/g, '').replace(/\s+/g, ' ').trim();
const words = s => strip(s).split(' ').filter(Boolean);

function transferMarks(base, wit) {
  const bl = letters(base);
  if (bl.map(norm).join('') !== stripW(wit)) return null;
  const out = []; let bi = 0;
  for (const ch of wit) {
    if (MARKS.test(ch)) { if (out.length) out[out.length - 1] += ch; continue; }
    if (ch === '\u0640') continue;
    out.push(bl[bi] || ch); bi++;
  }
  if (bi !== bl.length) return null;
  return out.join('');
}

const report = [];
F.verses.forEach(v => {
  const bw = words(v.sadr + ' ' + v.ajuz);
  const setB = new Set(bw);
  let best = null, bestScore = 0;
  TB.forEach(t => {
    const tw = words(t.sadr + ' ' + t.ajuz);
    const setT = new Set(tw);
    const sc = bw.filter(w => setT.has(w)).length / Math.max(bw.length, tw.length);
    if (sc > bestScore) { bestScore = sc; best = t; }
  });
  if (!best || bestScore < 0.7) return;
  // the first two words of the sadr must agree, or it is the wrong line
  const b2 = words(v.sadr).slice(0, 2).join(' '), t2 = words(best.sadr).slice(0, 2).join(' ');
  if (b2 !== t2) return;

  const tabWords = (best.sadr + ' ' + best.ajuz).split(/\s+/);
  const filled = [];
  const fix = txt => txt.split(/\s+/).map(w => {
    if ((w.match(MARKS) || []).length > 0) return w;          // already marked: leave it
    const sw = stripW(w);
    const cands = tabWords.filter(t => stripW(t) === sw);
    if (cands.length !== 1) return w;
    const t = transferMarks(w, cands[0]);
    if (!t || t === w) return w;
    filled.push({ from: w, to: t });
    return t;
  }).join(' ');
  const ns = fix(v.sadr), na = fix(v.ajuz);
  if (!filled.length) return;

  const hit = scans(ns + ' ' + na);
  report.push({ n: v.n, page: best.page, score: +bestScore.toFixed(2), filled: filled.length,
    sample: filled.slice(0, 3).map(f => f.from + '→' + f.to).join('  '),
    before: v.scan, after: hit ? 'exact' : v.scan, sadr: ns, ajuz: na, digits: hit ? { sadr: hit.sadr, ajuz: hit.ajuz } : null, k: hit ? hit.k : null });
});

const flips = report.filter(r => r.after === 'exact' && r.before !== 'exact');
console.log('verses matched to Tabrizi with unmarked words:', report.length);
console.log('words filled from Tabrizi:', report.reduce((a, r) => a + r.filled, 0));
console.log('verses that now scan as الطويل:', flips.length, flips.map(r => r.n).join(',') || '—');
report.filter(r => r.before !== 'exact').slice(0, 20).forEach(r =>
  console.log('  v' + r.n + ' ص' + r.page + ' score ' + r.score + ' +' + r.filled + ' كلمات | ' + r.sample + ' → ' + r.after));

if (WRITE) {
  report.forEach(r => {
    const v = F.verses.find(x => x.n === r.n); if (!v) return;
    v.sadr = r.sadr; v.ajuz = r.ajuz;
    v.filledBy = v.filledBy || {};
    v.filledBy['التبريزي'] = (v.filledBy['التبريزي'] || 0) + r.filled;
    v.filledCount = (v.filledCount || 0) + r.filled;
    if (r.after === 'exact' && v.scan !== 'exact') { v.scan = 'exact'; v.digits = r.digits; v.k = r.k; delete v.note; }
  });
  fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
  fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');
  const ex = F.verses.filter(v => v.scan === 'exact').length;
  console.log('written. exact:', ex, '| not confirmed:', F.verses.length - ex);
}
