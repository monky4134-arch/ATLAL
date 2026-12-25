const fs = require('fs');
const P = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const scan = JSON.parse(fs.readFileSync('/tmp/src/scan2.json', 'utf8'));
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const MARKS = /[\u064B-\u0652\u0670]/;
function unmarkedCount(w) {
  const ch = w.split(''); let n = 0;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (!/[\u0621-\u064A]/.test(c) || 'اويىآأإؤئء'.includes(c)) continue;
    const nx = ch[i + 1];
    if (nx && MARKS.test(nx)) continue;
    if (i === ch.length - 1) continue;
    n++;
  }
  return n;
}
function splitAtDigits(text, k) {
  const words = text.split(' ');
  let acc = '', best = { i: 1, d: 1e9 };
  for (let i = 1; i < words.length; i++) {
    acc += words[i - 1];
    const d = Math.abs(P.toDigits(acc).digits.length - k);
    if (d < best.d) best = { i, d };
  }
  return { sadr: words.slice(0, best.i).join(' '), ajuz: words.slice(best.i).join(' ') };
}
const out = [];
raw.forEach((v, idx) => {
  const s = scan[idx];
  const text = clean(v.text);
  const blocks = v.blocks.filter(b => !/^(الشرح والغريب|تمّت|تمت)/.test(b));
  let gharib = '', sharh = '';
  blocks.forEach(b => {
    if (b.includes('·') || /^[^:]{2,25}:/.test(b)) { if (!gharib) gharib = b; else if (!sharh) sharh = b; }
    else if (!sharh) sharh = b;
  });
  if (gharib && sharh && sharh.includes('·')) { const t = gharib; gharib = sharh; sharh = t; }
  const exact = s.status === 'exact' || s.status === 'exact-after-space';
  const sp = exact ? splitAtDigits(text, s.k) : { sadr: text, ajuz: '' };
  const words = text.split(' ');
  const unmarked = words.reduce((n, w) => n + unmarkedCount(w), 0);
  out.push({
    n: v.n,
    sadr: sp.sadr, ajuz: sp.ajuz,
    gharib, sharh,
    scan: exact ? 'exact' : 'unresolved',
    digits: exact ? { sadr: s.sadr, ajuz: s.ajuz } : null,
    boundaryFixes: (s.fixes || []).length ? s.fixes : undefined,
    note: exact ? undefined : 'ضبط المصدر لا ينضبط على الطويل هنا (' + (unmarked === 1 ? 'حرف واحد غير مشكول' : unmarked === 2 ? 'حرفان غير مشكولين' : unmarked + ' أحرف غير مشكولة') + ')'
  });
});
const meta = {
  title: 'معلقة امرئ القيس', poet: 'امرؤ القيس بن حجر الكندي', meter: 'الطويل', rhyme: 'اللام',
  count: out.length,
  base: 'ديوان العرب — النصّ المشكول كما هو، بلا تعديل',
  checks: 'طوبق على طبعة F. E. Johnson 1893 (٨٣ بيتًا) وعلى ميزان العرب والديوان وتعلّم العربية',
  exact: out.filter(v => v.scan === 'exact').length
};
fs.writeFileSync('/tmp/src/data.json', JSON.stringify({ meta, verses: out }, null, 1));
console.log('verses', out.length, 'exact', meta.exact, 'unresolved', out.length - meta.exact);
