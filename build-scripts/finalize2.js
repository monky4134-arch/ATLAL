const fs = require('fs');
const Z = JSON.parse(fs.readFileSync('/tmp/src/zdata2.json', 'utf8'));
const P = require('../js/prosody.js');
const OVERRIDES = require('./overrides.js');
const clean = s => s.replace(/\s+/g, ' ').trim();
const scrub = t => {
  const cuts = ['ص\\d+ - كتاب شرح المعلقات', 'كتاب شرح المعلقات السبع', '## فصول الكتاب', '- الفهارس', 'المكتبة الشاملة', 'تأليف: الزوزني'];
  let out = t;
  cuts.forEach(c => { const i = out.search(new RegExp(c)); if (i > 0) out = out.slice(0, i); });
  return out.replace(/^[-\s]+/, '').trim();
};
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
  let text = v.text, fixes = [];
  OVERRIDES.filter(o => o.n === v.n).forEach(o => {
    if (text.includes(o.from)) { text = text.replace(o.from, o.to); fixes.push(o); }
  });
  let sadr = (text.split(' ◆ ')[0] || '').trim(), ajuz = (text.split(' ◆ ')[1] || '').trim();
  if (v.scan === 'exact' && v.k) {
    const words = text.replace(/◆/g, ' ').split(' ').filter(Boolean);
    let acc = '', best = { i: 1, d: 1e9 };
    for (let i = 1; i < words.length; i++) { acc += words[i - 1]; const d = Math.abs(P.toDigits(acc).digits.length - v.k); if (d < best.d) best = { i, d }; }
    sadr = words.slice(0, best.i).join(' '); ajuz = words.slice(best.i).join(' ');
  }
  const srcs = Object.entries(v.filledBy || {});
  const prov = 'الزوزني، الشاملة، ص' + v.page
    + (srcs.length ? ' · أُكملت حركات ' + v.filledCount + ' كلمة من ' + srcs.map(([k]) => k).join(' و') : '');
  return {
    n: v.n, page: v.page, sadr, ajuz,
    sharh: scrub(v.sharh),
    gloss: g.length ? g : undefined,
    scan: v.scan,
    digits: v.digits || undefined,
    prov,
    variants: v.conflicts && v.conflicts.length ? v.conflicts.map(c => c.forms.join(' / ')) : undefined,
    note: v.scan === 'unresolved' ? 'لم أُثبت تقطيعًا لهذا البيت: ضبط الطبعة ناقص، ولم يكتمل من النسخ الأخرى ما يكفي لانضباطه على الطويل. لم أغيّر حرفًا من نصّ المصدر' + (srcs.length ? '، وأُكملت حركات ' + v.filledCount + ' كلمة من نسخة أخرى منسوبة' : '') + '.' : undefined,
    textFixes: fixes.length ? fixes.map(f => ({ from: f.from, to: f.to, why: f.why })) : undefined
  };
});
const meta = {
  title: 'معلقة امرئ القيس', poet: 'امرؤ القيس بن حجر الكندي', meter: 'الطويل', rhyme: 'اللام',
  count: verses.length,
  base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
  baseNote: 'الحروف كلها للزوزني. الحركات الناقصة أُكملت من نسخة مشكولة أخرى حيث تطابقت الحروف كلمةً كلمة، وكل بيت يذكر مصدر الإكمال.',
  sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
  exact: verses.filter(v => v.scan === 'exact').length
};
fs.writeFileSync('/tmp/src/final.json', JSON.stringify({ meta, verses }, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify({ meta, verses }) + ';\n');
console.log('verses', verses.length, 'exact', meta.exact, 'with gloss', verses.filter(v => v.gloss).length, 'with variants', verses.filter(v => v.variants).length);
console.log(JSON.stringify(verses[6], null, 1).slice(0, 700));
