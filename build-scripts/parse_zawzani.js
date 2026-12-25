const fs = require('fs');
const AR = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => AR.indexOf(c)).join(''), 10);
const files = fs.readdirSync('/tmp/src/shamela').filter(f => f.endsWith('.txt')).sort((a, b) => parseInt(a) - parseInt(b));
const verses = {}; let cur = null;
for (const f of files) {
  let t = fs.readFileSync('/tmp/src/shamela/' + f, 'utf8');
  const i = t.indexOf('- الفهارس');
  if (i > 0) t = t.slice(i + 8);
  const lines = t.split('\n').map(l => l.trim());
  const page = parseInt(f);
  for (const l of lines) {
    if (!l) continue;
    let m = l.match(/^([٠-٩]+)\s*-$/);
    if (m) { const nn = a2i(m[1]); if (nn > 81) { cur = null; continue; } cur = { n: nn, verse: '', sharh: [], footnotes: [], page }; verses[cur.n] = cur; continue; }
    if (!cur) continue;
    if (/^([٠-٩]+)\s+\S/.test(l)) { cur.footnotes.push(l.replace(/^([٠-٩]+)\s+/, '')); continue; }
    if (!cur.verse && l.includes('...')) { cur.verse = l; continue; }
    if (cur && cur.verse && l.includes('...') && cur.n + 1 <= 81 && !verses[cur.n + 1]) {
      // a verse whose number marker fell on the previous page
      cur = { n: cur.n + 1, verse: l, sharh: [], footnotes: [], page };
      verses[cur.n] = cur; continue;
    }
    if (cur.verse) cur.sharh.push(l);
  }
}
const nums = Object.keys(verses).map(Number).sort((a, b) => a - b);
const withVerse = nums.filter(n => verses[n].verse);
const missing = []; for (let n = 1; n <= Math.max(...withVerse); n++) if (!verses[n] || !verses[n].verse) missing.push(n);
console.log('verses', withVerse.length, 'max', Math.max(...withVerse), 'missing', missing.join(',') || 'none');
console.log('pages', Math.min(...withVerse.map(n => verses[n].page)), '-', Math.max(...withVerse.map(n => verses[n].page)));
fs.writeFileSync('/tmp/src/zawzani.json', JSON.stringify(verses, null, 1));
[1, 40, 78].forEach(n => { const v = verses[n]; if (v) { console.log('\n', n, 'ص' + (v.page - 10), '|', v.verse.slice(0, 90)); console.log('   sharh:', v.sharh.join(' ').slice(0, 160)); console.log('   footnotes:', (v.footnotes||[]).join(' / ').slice(0, 120)); } });
