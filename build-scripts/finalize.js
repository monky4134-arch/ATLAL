const fs = require('fs');
const Z = JSON.parse(fs.readFileSync('/tmp/src/zdata.json', 'utf8'));
const P = require('../js/prosody.js');
const clean = s => s.replace(/\s+/g, ' ').trim();
// glossary: pull "X: Y" pairs out of الزوزني's own sharh + footnotes
function gloss(sharh, notes) {
  const segs = (sharh + ' ' + notes.join(' ')).split(/[؛.]/);
  const out = [];
  segs.forEach(s => {
    const m = s.match(/^\s*([\u0621-\u064A\u064B-\u0652\s]{2,28}?)\s*:\s*(.{6,150})$/);
    if (!m) return;
    const k = clean(m[1]), v = clean(m[2]);
    if (k.split(' ').length > 4) return;
    if (out.some(o => o[0] === k)) return;
    out.push([k, v]);
  });
  return out.slice(0, 6);
}
const verses = Z.map(v => {
  const g = gloss(v.sharh, v.footnotes);
  let sadr = v.text, ajuz = '';
  if (v.scan === 'exact' && v.k) {
    const words = v.text.split(' ');
    let acc = '', best = { i: 1, d: 1e9 };
    for (let i = 1; i < words.length; i++) { acc += words[i - 1]; const d = Math.abs(P.toDigits(acc).digits.length - v.k); if (d < best.d) best = { i, d }; }
    sadr = words.slice(0, best.i).join(' '); ajuz = words.slice(best.i).join(' ');
  } else {
    const parts = v.base.split(' ◆ ');
    sadr = parts[0] || v.text; ajuz = parts[1] || '';
  }
  return {
    n: v.n, page: v.page, sadr, ajuz,
    sharh: v.sharh,
    gloss: g.length ? g : undefined,
    scan: v.scan,
    digits: v.digits || undefined,
    note: v.scan === 'unresolved' ? 'ضبط هذه الطبعة ناقص في هذا البيت، فلم أُثبت تقطيعًا. النصّ كما في الأصل بلا تعديل.' : undefined,
    baseText: v.base
  };
});
const meta = {
  title: 'معلقة امرئ القيس', poet: 'امرؤ القيس بن حجر الكندي', meter: 'الطويل', rhyme: 'اللام',
  count: verses.length,
  base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ)، طبعة المكتبة الشاملة — النصّ كما هو بلا تعديل',
  baseNote: 'حركات ناقصة كثيرة في هذه الطبعة؛ أُكملت الحركات من طبعة مشكولة أخرى حيث اتفقت الحروف، والحروف لم تُمسّ',
  sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
  exact: verses.filter(v => v.scan === 'exact').length
};
fs.writeFileSync('/tmp/src/final.json', JSON.stringify({ meta, verses }, null, 1));
console.log('verses', verses.length, 'exact', meta.exact);
console.log('with glossary', verses.filter(v => v.gloss).length);
[1, 2, 6].forEach(n => { const v = verses.find(x => x.n === n); console.log('\n' + n, v.scan, '| ص' + v.page); console.log('  ', v.sadr.slice(0, 60), '||', v.ajuz.slice(0, 40)); console.log('   gloss:', JSON.stringify((v.gloss || []).slice(0, 3))); });
