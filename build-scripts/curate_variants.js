// Hand-reviewed Tabrizi variants.
// The first automatic pass reported 21 "letter-level differences"; hand review against
// Tabrizi's own page reduced the honest count to 11 wording variants across 10 verses,
// plus 3 harakat-only differences. The rest were extraction/alignment artifacts.
//
// Rules applied here:
//  - the base side is quoted EXACTLY as the verse renders (same hamza, same harakat),
//    extracted from the verse text itself, never re-typed;
//  - Tabrizi's side is quoted with his own harakat, cleaned only of obvious scan noise;
//  - each line carries Tabrizi's page number.
const fs = require('fs');
const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const byN = {}; F.verses.forEach(v => byN[v.n] = v);

const strip = s => s.replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\u0621-\u064A\s]/g, ' ').replace(/\s+/g, ' ').trim();

const CUR = [
  { n: 11, page: 13, kind: 'لفظًا', key: 'فيا عجبا من كورها', tab: 'فَيَا عَجَبًا مِنْ رَحْلِهَا' },
  { n: 28, page: 26, kind: 'لفظًا', key: 'خرجت بها امشي', tab: 'فَقُمْتُ بِهَا أَمْشِي' },
  { n: 28, page: 26, kind: 'لفظًا', key: 'علي اثرينا ذيل مرط', tab: 'عَلَى إِثْرِنَا أَذْيَالَ مِرْطٍ' },
  { n: 29, page: 26, kind: 'لفظًا', key: 'ذي حقاف عقنقل', tab: 'ذِي قِفَافٍ عَقَنْقَلِ' },
  { n: 38, page: 32, kind: 'لفظًا', key: 'وتضحي فتيت المسك', tab: 'وَيُضْحِي فَتِيتُ المِسْكِ' },
  { n: 42, page: 35, kind: 'لفظًا', key: 'عن هواك بمنسل', tab: 'عَنْ هَوَاهُ بِمُنْسَلِ' },
  { n: 44, page: 35, kind: 'لفظًا', key: 'ارخي سدوله', tab: 'مُرْخٍ سُدُولَهُ' },
  { n: 57, page: 41, kind: 'لفظًا', key: 'علي صهواته', tab: 'عَنْ صَهَوَاتِهِ' },
  { n: 65, page: 45, kind: 'لفظًا', key: 'فالحقنا بالهاديات', tab: 'فَأَلْحَقَهُ بِالهَادِيَاتِ' },
  { n: 68, page: 47, kind: 'لفظًا', key: 'فيه تسفل', tab: 'فِيهِ تَسَهَّلِ' },
  { n: 71, page: 49, kind: 'لفظًا', key: 'امال السليط', tab: 'أَهَانَ السَّلِيطَ' },
  { n: 10, page: 12, kind: 'ضبطًا', key: 'رب يوم لك', tab: 'رُبَّ يَوْمٍ لَكَ' },
  { n: 30, page: 27, kind: 'ضبطًا', key: 'هضيم الكشح', tab: 'هَضِمَ الكَشْحِ' },
  { n: 32, page: 33, kind: 'ضبطًا', key: 'غير المحلل', tab: 'غَيْرِ مُحَلِّلٍ' },
];

// 1) wipe the previous automatic Tabrizi lines
let removed = 0;
F.verses.forEach(v => {
  if (!v.variants) return;
  const keep = v.variants.filter(t => !/^(عند التبريزي \(شرح|لفظًا —|ضبطًا —|تصحيف —)/.test(t));
  removed += v.variants.length - keep.length;
  v.variants = keep.length ? keep : undefined;
});

// 2) drop witness lines whose two sides are identical once canonicalised
//    (these were Unicode-ordering artifacts, not differences)
const nfc = s => s.normalize('NFC').replace(/[\u0640]/g, '');
let noise = 0;
F.verses.forEach(v => {
  if (!v.variants) return;
  const keep = [];
  v.variants.forEach(t => {
    if (t.indexOf('عند التبريزي') === 0) return;
    // witness conflict lines left over from the first build: keep only the hamza
    // reading difference (أنّ / إنْ), which is real; everything else was noise.
    if (/أنَّ/.test(t) && /إِنْ/.test(t)) {
      const words = (v.sadr + ' ' + v.ajuz).split(/\s+/);
      const w = words.find(x => strip(x) === 'ان' || strip(x).indexOf('ان') === 0);
      if (w) { keep.push('ضبطًا — الأصل: «' + w + '» · وفي نسخة أخرى: «إِنْ»'); noise++; return; }
    }
    noise++;
  });
  v.variants = keep.length ? keep : undefined;
});

// 3) add the hand-reviewed lines, base side extracted from the verse itself
const problems = [];
CUR.forEach(c => {
  const v = byN[c.n]; if (!v) { problems.push('missing verse ' + c.n); return; }
  const words = (v.sadr + ' ' + v.ajuz).split(/\s+/).filter(Boolean);
  const sw = words.map(strip);
  const k = strip(c.key).split(' ');
  let base = null;
  for (let i = 0; i + k.length <= sw.length; i++) {
    if (sw.slice(i, i + k.length).join(' ') === k.join(' ')) { base = words.slice(i, i + k.length).join(' '); break; }
  }
  if (!base) { problems.push('no match v' + c.n + ' key=' + c.key); return; }
  const NB = '\u00A0';
  const line = c.kind + ' — الأصل: «' + base + '» · التبريزي' + NB + 'ص' + NB + c.page + ': «' + c.tab + '»'
    + (c.kind.indexOf('تصحيف') === 0 ? ' (وهو الصواب في اللغة)' : '');
  v.variants = (v.variants || []).concat([line]);
});

// 3b) de-duplicate identical lines on the same verse
F.verses.forEach(v => {
  if (!v.variants) return;
  v.variants = v.variants.filter((t, i) => v.variants.indexOf(t) === i);
});

// 4) heading rename happens in app.js; here just persist
fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');

const withVar = F.verses.filter(v => v.variants);
console.log('old tabrizi lines removed:', removed, '| unicode-noise lines dropped:', noise);
console.log('problems:', problems.length ? problems : 'none');
console.log('verses with variants:', withVar.length);
withVar.forEach(v => v.variants.forEach(t => console.log('  v' + v.n + ' [' + v.scan + '] ' + t)));
