// Emit js/data.js holding both poems. امرؤ القيس keeps its finished data untouched;
// طرفة is added from its own build with an id.
const fs = require('fs');
const imru = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const tarafa = JSON.parse(fs.readFileSync('/tmp/src/tarafa_poem.json', 'utf8'));
const zuhair = JSON.parse(fs.readFileSync('/tmp/src/zuhair_poem.json', 'utf8'));
const labid = JSON.parse(fs.readFileSync('/tmp/src/labid_poem.json', 'utf8'));
// Footnote markers in this edition print as a digit glued to the end of a word
// («الانتجاع٣», «حرّتان٢»). They belong to the footnote list, not to the sentence,
// so they are lifted out of the body text here.
const FN = /([\u0621-\u064A])([\u0660-\u0669]+)(?=\s|$|[\u060C.\u061B:\u00BB\u00AB)])/g;
let fnCount = {};
const stripFN = (s, id) => {
  if (!s) return s;
  const n = (s.match(FN) || []).length;
  if (n) fnCount[id] = (fnCount[id] || 0) + n;
  return s.replace(FN, '$1');
};
[imru, tarafa, zuhair, labid].forEach(p => {
  const id = p.meta.id || p.meta.title;
  p.verses.forEach(v => {
    v.sharh = stripFN(v.sharh, id);
    v.ghareeb = stripFN(v.ghareeb, id);
    if (v.gloss) v.gloss = v.gloss.map(g => [stripFN(g[0], id), stripFN(g[1], id)]);
  });
});
console.log('footnote markers lifted out of the body text:', JSON.stringify(fnCount));

const out = {
  poems: [
    { id: 'imru', meta: Object.assign({}, imru.meta, { short: 'امرؤ القيس' }), verses: imru.verses },
    { id: 'tarafa', meta: Object.assign({}, tarafa.meta, { short: 'طرفة' }), verses: tarafa.verses },
    { id: 'zuhair', meta: Object.assign({}, zuhair.meta, { short: 'زهير' }), verses: zuhair.verses },
    { id: 'labid', meta: Object.assign({}, labid.meta, { short: 'لبيد' }), verses: labid.verses }
  ]
};
fs.writeFileSync('/tmp/src/poems.json', JSON.stringify(out, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEMS = ' + JSON.stringify(out.poems) + ';\n');
console.log('poems:', out.poems.map(p => p.meta.title + ' (' + p.verses.length + ' verses, ' + p.meta.exact + ' exact)').join(' | '));
