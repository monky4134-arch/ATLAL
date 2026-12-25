const fs = require('fs');
const dir = '/tmp/src/tabrizi';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort((a, b) => parseInt(a) - parseInt(b));
const out = [];
files.forEach(f => {
  let t = fs.readFileSync(dir + '/' + f, 'utf8');
  const i = t.indexOf('- الفهارس');
  if (i > 0) t = t.slice(i + 8);
  t.split('\n').forEach(l => {
    const line = l.trim();
    if (!line || line.length < 12) return;
    // a verse line in Tabrizi is bracketed: (hemistich ... hemistich)
    const m = line.match(/^\(?\s*([\u0621-\u064A\u064B-\u0652\s]{6,})\s*\.\.\.\s*([\u0621-\u064A\u064B-\u0652\s]{6,})\s*\)?$/);
    if (m) out.push({ page: parseInt(f) + 1, sadr: m[1].trim(), ajuz: m[2].trim() });
  });
});
console.log('verse-like lines', out.length);
out.slice(0, 5).forEach(v => console.log(' ص' + v.page, v.sadr.slice(0, 40), '...', v.ajuz.slice(0, 30)));
fs.writeFileSync('/tmp/src/tabrizi_verses.json', JSON.stringify(out, null, 1));
