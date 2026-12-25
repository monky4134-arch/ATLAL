const fs = require('fs');
const P = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const scan = JSON.parse(fs.readFileSync('/tmp/src/scan2.json', 'utf8'));
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const MARKS = /[\u064B-\u0652\u0670]/;
const isUnmarked = w => {
  // a consonant letter with no diacritic that is not a long vowel / not final
  const chars = w.split('');
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (!/[\u0621-\u064A]/.test(c)) continue;
    if ('اويىآأإؤئء'.includes(c)) continue;
    const next = chars[i + 1];
    if (next && MARKS.test(next)) continue;
    if (i === chars.length - 1) continue;
    return true;
  }
  return false;
};
const rows = [];
raw.forEach((v, i) => {
  const s = scan[i];
  if (s.status !== 'unresolved') return;
  const text = clean(v.text);
  const words = text.split(' ');
  // find the word where the digit stream first diverges from الطويل's ideal (approximate: compare to the most common pattern)
  const d = P.toDigits(text).digits;
  const ideal = '11010110101011010110110' + '11010110101011010110110';
  let p = 0; while (p < d.length && p < ideal.length && d[p] === ideal[p]) p++;
  let acc = '', wi = 0;
  for (let k = 0; k < words.length; k++) { if (acc.length <= p) { wi = k; } acc += P.toDigits(words[k]).digits; }
  const w = words[wi] || '';
  rows.push({ n: v.n, pos: p, word: w, unmarked: isUnmarked(w), full: text });
});
const um = rows.filter(r => r.unmarked), vc = rows.filter(r => !r.unmarked);
console.log('unresolved', rows.length, '| divergence at an unmarked (ناقص الضبط) word:', um.length, '| at a fully vocalised word:', vc.length);
console.log('\n--- ناقص الضبط (عيّنة) ---');
um.slice(0, 12).forEach(r => console.log(String(r.n).padStart(2), r.word));
console.log('\n--- مضبوط بالكامل (يحتاج فحصًا) ---');
vc.forEach(r => console.log(String(r.n).padStart(2), r.word.padEnd(18), '|', r.full.slice(0, 72)));
fs.writeFileSync('/tmp/src/classify.json', JSON.stringify(rows, null, 1));
