const fs = require('fs');

const txt = fs.readFileSync('/tmp/src/mishkat.txt', 'utf8');
const lines = txt.split('\n');

// strip diacritics for matching
const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\u0621-\u064A\s]/g, '').replace(/\s+/g, ' ').trim();

const blocks = [];
let cur = null;
lines.forEach(l => {
  const t = l.trim();
  const m = t.match(/^(\d+)\.\s*(\d+)$/);
  if (m) { if (cur) blocks.push(cur); cur = { idx: +m[1], num: +m[2], lines: [] }; return; }
  if (cur) cur.lines.push(t);
});
if (cur) blocks.push(cur);

const verses = blocks.map(b => {
  const ls = b.lines.filter(Boolean);
  const v = { idx: b.idx, num: b.num, sadr: '', ajuz: '', page: '', gharib: '', maana: '', variants: [], notes: [] };
  let i = 0;
  // first two lines are the two hemistichs (if present)
  while (i < ls.length && !v.sadr && /[\u0621-\u064A]/.test(ls[i]) && !/^ج\d/.test(ls[i]) && !/^(غريبه|معناه)/.test(ls[i])) { v.sadr = ls[i]; i++; break; }
  while (i < ls.length && !v.ajuz && /[\u0621-\u064A]/.test(ls[i]) && !/^ج\d/.test(ls[i]) && !/^(غريبه|معناه)/.test(ls[i])) { v.ajuz = ls[i]; i++; break; }
  for (; i < ls.length; i++) {
    const t = ls[i];
    if (/^ج\d/.test(t)) { v.page = t; continue; }
    if (t.startsWith('غريبه:')) { v.gharib = t.replace(/^غريبه:\s*/, '').replace(/\s*الشرح بصفحته في الشاملة\s*$/, ''); continue; }
    if (t.startsWith('معناه:')) { v.maana = t.replace(/^معناه:\s*/, '').replace(/\s*الشرح بصفحته في الشاملة\s*$/, ''); continue; }
    if (t.startsWith('- ومثله في')) { v.variants.push(t.replace(/^-\s*/, '')); continue; }
    if (t.startsWith('غريبه ومعناه')) continue;
    if (t) v.notes.push(t);
  }
  return v;
});

const withText = verses.filter(v => v.sadr && v.ajuz);
console.log('blocks', verses.length, 'with text', withText.length);
console.log('numbers present:', verses.map(v => v.num).join(','));
console.log('missing text at:', verses.filter(v => !v.sadr || !v.ajuz).map(v => v.num).join(','));
withText.slice(0, 2).forEach(v => console.log(JSON.stringify(v, null, 1).slice(0, 900)));

fs.writeFileSync('/tmp/src/mishkat_parsed.json', JSON.stringify(verses, null, 1));

// align with diwanarab
const dw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const dwn = dw.map(v => strip(v.text));
withText.forEach(mv => {
  const target = strip(mv.sadr + ' ' + mv.ajuz);
  let best = null, bestScore = 0;
  dwn.forEach((d, i) => {
    const a = target.split(' '), b = d.split(' ');
    const setB = new Set(b);
    const common = a.filter(w => setB.has(w)).length;
    const score = common / Math.max(a.length, b.length);
    if (score > bestScore) { bestScore = score; best = dw[i].n; }
  });
  mv.dw = best; mv.score = +bestScore.toFixed(2);
});
const matched = withText.filter(v => v.score >= 0.5);
console.log('aligned >=0.5:', matched.length, 'of', withText.length);
const dupes = {};
matched.forEach(v => { dupes[v.dw] = (dupes[v.dw] || 0) + 1; });
console.log('duplicate dw matches:', Object.entries(dupes).filter(([k, c]) => c > 1));
fs.writeFileSync('/tmp/src/mishkat_aligned.json', JSON.stringify(verses, null, 1));
