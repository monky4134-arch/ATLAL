// Generic parser for one mu'allaqa: الزوزني pages for the base text, التبريزي pages for the witness.
// usage: node parse_poem.js <slug> <baseFrom> <baseTo> <witFrom> <witTo>
const fs = require('fs');
const [slug, baseFrom, baseTo, witFrom, witTo] = process.argv.slice(2);
const AR = '٠١٢٣٤٦٧٨٩'.replace('٤', '٤'); // keep the digits explicit below
const DIGITS = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => DIGITS.indexOf(c)).join(''), 10);
const METRES = 'الطويل|الوافر|البسيط|الكامل|الرجز|الخفيف|المنسرح|السريع|المديد|المتقارب|الهزج|المضارع|المقتضب|الرمل|المجتث';

function pages(dir, from, to) {
  const raw = fs.readFileSync(dir, 'utf8');
  const out = [];
  const seen = new Set();
  for (const b of raw.split('###PAGE ').slice(1)) {
    const nl = b.indexOf('\n');
    const page = parseInt(b.slice(0, nl).trim(), 10);
    if (!(page >= +from && page <= +to)) continue;
    let t = b.slice(nl + 1);
    const i = t.indexOf('الفهارس');
    if (i > 0) { const j = t.indexOf('\n', i); t = t.slice(j + 1); }
    const body = t.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
    if (seen.has(body)) { console.log('  duplicate page in the digital copy:', page); continue; }
    seen.add(body);
    out.push({ page, lines: t.split('\n').map(l => l.trim()).filter(Boolean) });
  }
  return out;
}

// ---- base: الزوزني ----
const verses = {};
let cur = null, quote = false;
for (const { page, lines } of pages('/tmp/src/' + slug + '/all.txt', baseFrom, baseTo)) {
  let first = true;
  for (const l of lines) {
    if (/^ص\s*\d+\s*-\s*كتاب/.test(l)) continue;
    if (l.startsWith('# ') || l.startsWith('تأليف:') || l.startsWith('- ')) continue;
    if (/^اذهب$/.test(l) || /^ص\s*\d+\s*اذهب$/.test(l)) continue;
    const isFirst = first; first = false;
    if (new RegExp('\\[(' + METRES + ')\\]').test(l)) { quote = true; if (cur && cur.verse) cur.sharh.push(l); continue; }
    const m = l.match(/^([٠-٩]+)\s*-$/);
    if (m) {
      const nn = a2i(m[1]); quote = false;
      cur = verses[nn] && verses[nn].verse ? verses[nn] : { n: nn, verse: '', ghareeb: [], sharh: [], footnotes: [], page, pages: [page] };
      verses[nn] = cur; continue;
    }
    if (/^([٠-٩]+)\s+\S/.test(l)) { if (cur) cur.footnotes.push(l.replace(/^([٠-٩]+)\s+/, '')); continue; }
    if (!cur) continue;
    const verseLike = /\s\.{3,}\s/.test(l) || (l.includes('...') && l.length < 220);
    if (verseLike && quote) { cur.sharh.push(l); continue; }
    if (verseLike) {
      if (!cur.verse) { cur.verse = l; if (!cur.pages.includes(page)) cur.pages.push(page); continue; }
      if (isFirst && !verses[cur.n + 1]) {
        cur = { n: cur.n + 1, verse: l, ghareeb: [], sharh: [], footnotes: [], page, pages: [page] };
        verses[cur.n] = cur; continue;
      }
      cur.sharh.push(l); continue;
    }
    if (!cur.pages.includes(page)) cur.pages.push(page);
    if (!cur.verse) { cur.ghareeb.push(l); continue; }
    if (/^يقول[:：]/.test(l) || cur.sharh.length) cur.sharh.push(l); else cur.ghareeb.push(l);
  }
}
const nums = Object.keys(verses).map(Number).sort((a, b) => a - b);
const withVerse = nums.filter(n => verses[n].verse);
const gaps = [];
for (let n = 1; n <= Math.max(...withVerse); n++) if (!verses[n] || !verses[n].verse) gaps.push(n);
console.log(slug, '| base verses', withVerse.length, '| highest', Math.max(...withVerse), '| gaps', gaps.join(',') || 'none',
  '| sharh', withVerse.filter(n => verses[n].sharh.join('').length > 20).length,
  '| ghareeb', withVerse.filter(n => verses[n].ghareeb.join('').length > 5).length);
fs.writeFileSync('/tmp/src/' + slug + '_base.json', JSON.stringify(verses, null, 1));

// ---- witness: التبريزي ----
const out = [];
for (const { page, lines } of pages('/tmp/src/tab_' + slug + '/all.txt', witFrom, witTo)) {
  for (const l of lines) {
    if (/^ص\s*\d+\s*-\s*كتاب/.test(l)) continue;
    if (l.startsWith('# ') || l.startsWith('####') || l.startsWith('تأليف:') || l.startsWith('- ')) continue;
    if (/^اذهب$/.test(l) || /^فهرس الكتاب/.test(l)) continue;
    out.push({ page, line: l });
  }
}
const lines = [];
let buf = null;
for (const { page, line } of out) {
  if (/^\(/.test(line)) {
    if (buf) lines.push(buf);
    buf = { page, text: line };
    if (/\)\s*$/.test(line)) { lines.push(buf); buf = null; }
  } else if (buf) {
    buf.text += ' ' + line;
    if (/\)\s*$/.test(line)) { lines.push(buf); buf = null; }
  }
}
const clean = lines.map(v => ({ page: v.page, text: v.text.replace(/^\(/, '').replace(/\)\s*$/, '').trim() }));
console.log(slug, '| witness lines', clean.length, '| with separator', clean.filter(c => /\.{3}|…/.test(c.text)).length);
fs.writeFileSync('/tmp/src/' + slug + '_tab.json', JSON.stringify(clean.map((c, i) => ({ i: i + 1, page: c.page, text: c.text })), null, 1));
