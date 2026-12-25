// Parse طرفة بن العبد's mu'allaqa from الزوزني (Shamela book 11253, pages 99-130 = ص89-ص120)
// Rules: keep every letter as printed; one record per verse; page carried with the verse;
// ghareeb kept separate from the sharh; شواهد lines (introduced by a metre tag such as [الوافر] :)
// stay inside the commentary and are never promoted to a verse of the poem.
const fs = require('fs');
const AR = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => AR.indexOf(c)).join(''), 10);
const METRES = 'الطويل|الوافر|البسيط|الكامل|الرجز|الخفيف|المنسرح|السريع|المديد|المتقارب|الهزج|المضارع|المقتضب|الرمل|المجتث|المجتث|الدار|الوافر';

const raw = fs.readFileSync('/tmp/src/tarafa/all.txt', 'utf8');
const blocks = raw.split('###PAGE ').slice(1);
const pages = [];
const seen = new Set();
for (const b of blocks) {
  const nl = b.indexOf('\n');
  const page = parseInt(b.slice(0, nl).trim(), 10);
  if (!(page >= 99 && page <= 130)) continue;
  let t = b.slice(nl + 1);
  const i = t.indexOf('الفهارس');
  if (i > 0) { const j = t.indexOf('\n', i); t = t.slice(j + 1); }
  const body = t.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
  if (seen.has(body)) { console.log('duplicate page in the digital copy:', page); continue; } // Shamela repeats ص97 as ص98
  seen.add(body);
  pages.push({ page, lines: t.split('\n').map(l => l.trim()).filter(Boolean) });
}

const verses = {};
let cur = null;
let quote = false;
let firstLineOfPage = true;
for (const { page, lines } of pages) {
  firstLineOfPage = true;
  for (const l of lines) {
    if (/^ص\s*\d+\s*-\s*كتاب/.test(l)) continue;
    if (l === '# كتاب شرح المعلقات السبع للزوزني') continue;
    if (l.startsWith('تأليف:')) continue;
    if (l === '## فصول الكتاب') continue;
    if (/^اذهب$/.test(l) || /^ص\s*\d+\s*اذهب$/.test(l)) continue;
    if (l.startsWith('- ')) continue;

    const isFirst = firstLineOfPage; firstLineOfPage = false;

    // metre tag introducing a quoted line
    if (new RegExp('\\[(' + METRES + ')\\]').test(l)) { quote = true; if (cur && cur.verse) cur.sharh.push(l); continue; }

    const m = l.match(/^([٠-٩]+)\s*-$/);
    if (m) {
      const nn = a2i(m[1]);
      quote = false;
      cur = verses[nn] && verses[nn].verse ? verses[nn] : { n: nn, verse: '', ghareeb: [], sharh: [], footnotes: [], page, pages: [page] };
      verses[nn] = cur;
      continue;
    }
    if (/^([٠-٩]+)\s+\S/.test(l)) { if (cur) cur.footnotes.push(l.replace(/^([٠-٩]+)\s+/, '')); continue; }
    if (!cur) continue;

    const verseLike = /\s\.{3,}\s/.test(l) || (l.includes('...') && l.length < 220);
    if (verseLike && quote) { cur.sharh.push(l); continue; }
    if (verseLike) {
      if (!cur.verse) { cur.verse = l; if (!cur.pages.includes(page)) cur.pages.push(page); continue; }
      if (isFirst && !verses[cur.n + 1]) { // marker fell on the previous page
        cur = { n: cur.n + 1, verse: l, ghareeb: [], sharh: [], footnotes: [], page, pages: [page] };
        verses[cur.n] = cur;
        continue;
      }
      cur.sharh.push(l); // stray quoted line inside the commentary
      continue;
    }
    if (!cur.pages.includes(page)) cur.pages.push(page);
    if (!cur.verse) { cur.ghareeb.push(l); continue; }
    if (/^يقول[:：]/.test(l) || cur.sharh.length) cur.sharh.push(l);
    else cur.ghareeb.push(l);
  }
}

const nums = Object.keys(verses).map(Number).sort((a, b) => a - b);
const withVerse = nums.filter(n => verses[n].verse);
const noVerse = nums.filter(n => !verses[n].verse);
const missing = [];
for (let n = 1; n <= Math.max(...withVerse); n++) if (!verses[n] || !verses[n].verse) missing.push(n);
const withSharh = withVerse.filter(n => verses[n].sharh.join('').length > 20);
const withGhareeb = withVerse.filter(n => verses[n].ghareeb.join('').length > 5);
const badHalf = withVerse.filter(n => !/[.…]{3,}/.test(verses[n].verse));

console.log('verses with a verse line:', withVerse.length);
console.log('highest number:', Math.max(...withVerse));
console.log('numbers with no verse line:', noVerse.join(',') || 'none');
console.log('gaps in numbering:', missing.join(',') || 'none');
console.log('with sharh:', withSharh.length, '| with ghareeb:', withGhareeb.length);
console.log('verse lines without the ... separator:', badHalf.join(',') || 'none');
console.log('pages:', Math.min(...withVerse.map(n => verses[n].page)), '-', Math.max(...withVerse.map(n => verses[n].page)));
fs.writeFileSync('/tmp/src/tarafa.json', JSON.stringify(verses, null, 1));

for (const n of [1, 60, 61, 74, 75, 101, 102, 103]) {
  const v = verses[n];
  if (!v) { console.log('\n--- verse', n, 'MISSING'); continue; }
  console.log('\n--- verse', n, '| ص' + (v.page - 10), '|', v.verse);
  console.log('  sharh:', v.sharh.join(' ').slice(0, 110));
}
