// The first extraction pulled the sentence around each gloss out of الزوزني's sharh,
// so the glossary repeated the commentary. Keep only entries that add something:
// a real lexical term, and a meaning the sharh does not already say verbatim.
const fs = require('fs');
const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const STOP = /^(قيل|يقول|قال$|قال |يقال|ويروى|وقوله|قوله|ومنه|ومثله|والثاني|بعد ما|الواو|الفاء|الباء|ومن في|الباء في|وتقدير|وتحرير|والمعنى|عقرت|تحملوا)/;
const norm = s => (s || '').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();

let kept = 0, dropped = 0, verses = 0;
F.verses.forEach(v => {
  const sh = norm(v.sharh);
  const out = [];
  (v.gloss || []).forEach(g => {
    const t = g[0], m = norm(g[1]);
    const junk = STOP.test(t) || /قول |قوله|ومنه|يروى|تعالى/.test(t);
    const dup = m.length > 25 && sh.includes(m.slice(0, 25));
    if (junk || dup) { dropped++; return; }
    out.push([t, g[1].replace(/[\u0660-\u0669\u06F0-\u06F9]/g, '').replace(/\s+/g, ' ').trim()]); kept++;
  });
  if (out.length) { v.gloss = out; verses++; } else { delete v.gloss; }
});

fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');
console.log('gloss entries kept', kept, '| dropped', dropped, '| verses with a glossary', verses, '/', F.verses.length);
