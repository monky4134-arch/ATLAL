// Re-run the build's own scanner over the corrected text, so a declared spelling
// correction can never leave a stale "غير محسوم" (or a false "تطابق تام").
// Uses build_z2.js's scanner verbatim by evaluating its header, so both agree.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'build_z2.js'), 'utf8');
const header = src.slice(0, src.indexOf('function transfer('));
const mod = { exports: {} };
new Function('require', 'module', 'exports', '__dirname', header + '\nmodule.exports={scans,close,stripW};')(require, mod, mod.exports, __dirname);
const { scans } = mod.exports;

const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const nfc = s => (s || '').normalize('NFC');
const apply = v => {
  const m = {}; (v.spell || []).forEach(x => m[nfc(x.from)] = x.to);
  const f = t => !t ? t : t.split(/\s+/).map(w => m[nfc(w)] || w).join(' ');
  return f(v.sadr) + ' ' + f(v.ajuz);
};

const flips = [];
F.verses.forEach(v => {
  if (!v.spell) return;
  const hit = scans(apply(v));
  const now = hit ? 'exact' : 'unresolved';
  if (now !== v.scan) flips.push({ n: v.n, from: v.scan, to: now });
  if (hit && now !== v.scan) { v.scan = 'exact'; v.digits = { sadr: hit.sadr, ajuz: hit.ajuz }; v.k = hit.k; delete v.note; }
  if (!hit && now !== v.scan) { v.scan = 'unresolved'; v.digits = null; v.k = null; }
});

fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');
const ex = F.verses.filter(v => v.scan === 'exact').length;
console.log('status flips from the declared corrections:', flips.length, JSON.stringify(flips));
console.log('exact now:', ex, '/', F.verses.length, '| unresolved:', F.verses.length - ex);
