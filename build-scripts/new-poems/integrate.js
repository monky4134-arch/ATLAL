// Append newly built poems (amr, harith, antara — antara completed
// 2026-12-25 after Shamela pp.262-265 were fetched) to web/js/data.js POEMS.
// Append-only: existing poem objects stay byte-identical (last-read is stored
// by poem index, so existing indices must never move). Idempotent per poem id.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const dataPath = path.join(ROOT, 'web/js/data.js');
let src = fs.readFileSync(dataPath, 'utf8');
global.window = {};
require(dataPath);
const have = new Set(window.POEMS.map(p => p.id));
for (const id of ['amr', 'antara', 'harith']) {
  const f = path.join(__dirname, id + '.json');
  if (!fs.existsSync(f)) { console.log(id, 'not built yet — skipped'); continue; }
  if (have.has(id)) { console.log(id, 'already in data.js — skipped'); continue; }
  const poem = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (!src.trimEnd().endsWith('];')) throw new Error('unexpected data.js ending');
  src = src.trimEnd().slice(0, -2) + ',' + JSON.stringify(poem) + '];\n';
  console.log(id, 'appended:', poem.verses.length, 'verses');
}
fs.writeFileSync(dataPath, src);
delete require.cache[require.resolve(dataPath)];
global.window = {};
require(dataPath);
console.log('POEMS now:', window.POEMS.map(p => p.id + ':' + p.verses.length).join(' '),
  '= total', window.POEMS.reduce((a, p) => a + p.verses.length, 0));
