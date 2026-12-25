// Declared orthographic corrections to the base edition's text.
// Rule: the base string stays in the data untouched (sadr/ajuz); the correction is
// applied at render and disclosed on the page (count under the verse + the original
// forms). Only cases where the correct form is unambiguous and the meter is untouched.
const fs = require('fs');
const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));

const FIXES = [
  { from: 'عَلَّى', to: 'عَلَى' },
  { from: 'عَلَّي', to: 'عَلَيَّ', why: 'السياق يقتضي ضمير المتكلم «عليَّ»' },
  { from: 'عَلَىَّ', to: 'عَلَى' },
  { from: 'إَنَّ', to: 'إِنَّ' },
  { from: 'أثيتٍ', to: 'أَثِيثٍ', why: 'التبريزي ص30، وكتب اللغة: الأثيث الكثير النابت' },
];

let touched = 0, instances = 0;
F.verses.forEach(v => {
  v.spell = undefined;
  const found = [];
  FIXES.forEach(f => {
    let n = 0, exact = f.from;
    ['sadr', 'ajuz'].forEach(k => {
      if (!v[k]) return;
      v[k].split(/\s+/).forEach(w => {
        if (w.normalize('NFC') === f.from.normalize('NFC')) { n++; exact = w; }
      });
    });
    if (n) found.push({ from: exact, to: f.to, n, why: f.why });
  });
  if (found.length) { v.spell = found; touched++; instances += found.reduce((a, b) => a + b.n, 0); }
});

fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');
console.log('verses with declared spelling corrections:', touched, '| instances:', instances);
F.verses.filter(v => v.spell).forEach(v =>
  console.log('  v' + v.n, v.spell.map(s => s.from + '→' + s.to + '×' + s.n).join(', ')));
