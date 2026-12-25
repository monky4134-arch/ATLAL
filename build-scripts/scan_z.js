const fs = require('fs');
const P = require('../js/prosody.js');
const Z = JSON.parse(fs.readFileSync('/tmp/src/zawzani.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) { function w(pos, i) { if (i === slots.length) return pos === d.length; for (const p of slots[i]) if (d.substr(pos, p.length) === p && w(pos + p.length, i + 1)) return true; return false; } return w(0, 0); }
const nums = Object.keys(Z).map(Number).sort((a, b) => a - b).filter(n => Z[n].verse);
let exact = 0; const bad = [];
nums.forEach(n => {
  const text = clean(Z[n].verse.replace(/\s*\.\.\.\s*/, ' ◆ '));
  let hit = null;
  for (const v of P.digitVariants(text)) {
    const d = v.digits;
    for (let k = 14; k <= d.length - 14; k++) if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) { hit = { k, d }; break; }
    if (hit) break;
  }
  if (hit) exact++; else bad.push({ n, text, d: P.toDigits(text).digits, unmarked: P.toDigits(text).notes.length });
});
console.log('zawzani exact', exact, '/', nums.length);
console.log('unmarked notes total', bad.reduce((s, b) => s + b.unmarked, 0));
bad.slice(0, 8).forEach(b => console.log(' ', b.n, 'unmarked=' + b.unmarked, b.text.slice(0, 60)));
fs.writeFileSync('/tmp/src/scan_z.json', JSON.stringify({ exact, bad }, null, 1));
