// Parse التبريزي's شرح القصائد العشر for طرفة (Shamela book 37488, pages 54-99 = ص55-ص100)
// Verses are the parenthesised lines; everything else is commentary.
const fs = require('fs');
const raw = fs.readFileSync('/tmp/src/tab_t/all.txt', 'utf8');
const blocks = raw.split('###PAGE ').slice(1);
const out = [];
for (const b of blocks) {
  const nl = b.indexOf('\n');
  const page = parseInt(b.slice(0, nl).trim(), 10);
  let t = b.slice(nl + 1);
  const i = t.indexOf('فهرس الكتاب');
  if (i > 0) { const j = t.indexOf('\n', i); t = t.slice(j + 1); }
  for (const l of t.split('\n').map(x => x.trim()).filter(Boolean)) {
    if (/^ص\s*\d+\s*-\s*كتاب/.test(l)) continue;
    if (l.startsWith('# كتاب')) continue;
    if (l.startsWith('####')) continue;
    if (l.startsWith('- ')) continue;
    if (/^اذهب$/.test(l)) continue;
    out.push({ page, line: l });
  }
}
// verses: lines that begin with '(' and end with ')' and hold two halves
const verses = [];
let buf = null;
for (const { page, line } of out) {
  const isStart = /^\(/.test(line);
  if (isStart) {
    if (buf) verses.push(buf);
    buf = { page, text: line };
    if (/\)\s*$/.test(line)) { verses.push(buf); buf = null; }
  } else if (buf) {
    buf.text += ' ' + line;
    if (/\)\s*$/.test(line)) { verses.push(buf); buf = null; }
  }
}
const clean = verses.map(v => v.text.replace(/^\(/, '').replace(/\)\s*$/, '').trim());
console.log('parenthesised blocks:', verses.length);
const withSep = clean.filter(s => /\.{3}/.test(s) || /…/.test(s));
console.log('with a hemistich separator:', withSep.length);
fs.writeFileSync('/tmp/src/tab_t/verses.json', JSON.stringify(verses.map((v, i) => ({ i: i + 1, page: v.page, text: clean[i] })), null, 1));
clean.slice(0, 4).forEach((s, i) => console.log(i + 1, verses[i].page, '|', s));
console.log('...');
clean.slice(-3).forEach((s, i) => console.log(clean.length - 2 + i, '|', s));
