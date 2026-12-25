const fs = require('fs');
const Prosody = require('../js/prosody.js');

const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const solved = JSON.parse(fs.readFileSync('/tmp/src/verses_split.json', 'utf8'));

const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();

// split the verse words at the digit index closest to the metrical boundary
function splitAtDigits(text, k) {
  const words = text.split(' ');
  let acc = '';
  let best = { i: 1, d: 1e9 };
  for (let i = 1; i < words.length; i++) {
    acc += words[i - 1];
    const d = Math.abs(Prosody.toDigits(acc).digits.length - k);
    if (d < best.d) best = { i, d };
  }
  return { sadr: words.slice(0, best.i).join(' '), ajuz: words.slice(best.i).join(' ') };
}

const out = [];
raw.forEach((v, idx) => {
  const s = solved[idx];
  const text = clean(v.text);
  const blocks = v.blocks.slice();
  let gharib = '', sharh = '';
  blocks.forEach(b => {
    if (/^(الشرح والغريب|تمّت|تمت)/.test(b)) return;
    if (b.includes('·') || /^[^:]{2,25}:/.test(b)) { if (!gharib) gharib = b; else if (!sharh) sharh = b; }
    else if (!sharh) sharh = b;
  });
  // prefer the longer prose block as the explanation
  if (gharib && sharh && sharh.includes('·')) { const t = gharib; gharib = sharh; sharh = t; }

  let sadr = text, ajuz = '';
  if (s && s.sadrD) {
    const sp = splitAtDigits(text, s.split);
    sadr = sp.sadr; ajuz = sp.ajuz;
  }
  out.push({
    n: v.n, sadr, ajuz,
    gharib, sharh,
    digits: s && s.sadrD ? { sadr: s.sadrD, ajuz: s.ajuzD } : null,
    repairs: (s && s.repairs) || [],
    applied: (s && s.applied) || []
  });
});

const meta = {
  title: 'معلقة امرئ القيس',
  poet: 'امرؤ القيس بن حجر الكندي',
  meter: 'الطويل',
  rhyme: 'اللام',
  count: out.length,
  source: 'ديوان العرب (نصّ مشكول) — مطابَق على طبعة جونسون ١٨٩٣ وعلى «ميزان العرب» و«الديوان»'
};
fs.writeFileSync('/tmp/src/data.json', JSON.stringify({ meta, verses: out }, null, 1));
console.log('verses', out.length, 'with digits', out.filter(v => v.digits).length);
console.log(JSON.stringify(out[0], null, 1).slice(0, 800));
