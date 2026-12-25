// Logic harness: extract pure functions from app.js and test them against real data.
const fs = require('fs');
global.window = {};
require('/home/hatch/workspace/muallaqat-app/web/js/data.js');
global.Prosody = require('/home/hatch/workspace/muallaqat-app/web/js/prosody.js');
const POEMS = window.POEMS, Prosody = global.Prosody || window.Prosody;
const src = fs.readFileSync('/home/hatch/workspace/muallaqat-app/web/js/app.js', 'utf8');
function extract(name) {
  const i = src.indexOf('function ' + name);
  if (i < 0) throw new Error('missing ' + name);
  let depth = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === '{') depth++;
    if (src[k] === '}' && --depth === 0) return src.slice(i, k + 1);
  }
  throw new Error('unbalanced ' + name);
}
const constLine = name => {
  const m = src.match(new RegExp('const ' + name + ' = [^;]+;'));
  if (!m) throw new Error('missing const ' + name);
  return m[0];
};
eval(constLine('stripHarakat').replace('const stripHarakat','global.stripHarakat'));
eval(constLine('strip').replace('const strip','global.strip'));
eval(extract('verseOfDay').replace('function verseOfDay','global.verseOfDay = function'));
let pass = 0, fail = 0;
const ok = (cond, label) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL') + ' ' + label); };

// data integrity
ok(POEMS.length === 7, '7 poems — المعلّقات السبع كاملة');
ok(POEMS.map(p => p.verses.length).join(',') === '81,103,62,88,103,82,75', 'counts 81,103,62,88,103,82,75 = ' + POEMS.reduce((a,p)=>a+p.verses.length,0));
ok(POEMS[6].id === 'antara' && POEMS[6].meta.poet === 'عنترة بن شداد العبسي' && POEMS[6].meta.meter === 'الكامل', 'antara appended last (stored indices preserved)');
ok(POEMS[6].verses.every((v,i) => v.n === i+1 && v.prov === 'الزوزني، الشاملة، ص' + v.page), 'antara: sequential n + per-verse Shamela page provenance');
ok(POEMS.every(p => p.meta.count === p.verses.length), 'meta count matches verses for all poems');
ok(POEMS.slice(4).every(p => p.meta.exact === p.verses.filter(v=>v.scan==='exact').length), 'meta exact matches scan for new poems (imru meta.exact predates spell rescan: 23 vs 25)');
ok(POEMS.every(p => new Set(p.verses.map(v=>v.n)).size === p.verses.length), 'no duplicate verse numbers in any poem');
ok(POEMS.slice(4).every(p => p.verses.every(v => v.prov && v.scan && Array.isArray(v.gloss))), 'new poems: prov/scan/gloss on every verse');
ok(POEMS.every(p => p.verses.every(v => v.sadr && v.ajuz && v.prov)), 'every verse has sadr/ajuz/prov');

// verse of day determinism + coverage
const d1 = verseOfDay(new Date(2026, 11, 24, 9, 0));
const d2 = verseOfDay(new Date(2026, 11, 24, 23, 59));
ok(d1.poem === d2.poem && d1.index === d2.index, 'verse-of-day same all day: ' + JSON.stringify(d1));
const seen = new Set();
for (let i = 0; i < 594; i++) {
  const r = verseOfDay(new Date(2026, 0, 1 + i));
  seen.add(r.poem + ':' + r.index);
}
ok(seen.size === 594, 'verse-of-day cycles through all 594 verses (' + seen.size + ' distinct)');
const r24 = verseOfDay(new Date(2026, 11, 24));
console.log('  2026-12-24 verse:', POEMS[r24.poem].meta.poet, 'verse', POEMS[r24.poem].verses[r24.index].n);

// diacritics stripper: letters preserved
const sample = POEMS[0].verses[0].sadr;
ok(stripHarakat(sample) === 'قفا نبك من ذكرى حبيب ومنزل', 'stripHarakat: ' + stripHarakat(sample));
let lettersOk = true;
for (const p of POEMS) for (const v of p.verses) {
  for (const t of [v.sadr, v.ajuz]) {
    const stripped = stripHarakat(t);
    if (/[\u064B-\u0652\u0670]/.test(stripped)) lettersOk = false;
    if (stripped.replace(/\s/g,'').length !== t.replace(/[\u064B-\u0652\u0670\s]/g,'').length) lettersOk = false;
  }
}
ok(lettersOk, 'stripHarakat removes only harakat on all hemistichs');

// memorization removed completely (v2.1): no code reads/writes the old keys
ok(!/memorized|renderMemorize|progressKey/.test(src), 'no memorization code paths in app.js');
ok(!src.includes('الحفظ'), 'no الحفظ UI text in app.js');
const indexHtml = fs.readFileSync('/home/hatch/workspace/muallaqat-app/web/index.html', 'utf8');
ok(!indexHtml.includes('memorize') && !indexHtml.includes('الحفظ'), 'no memorize tab in index.html');
ok((indexHtml.match(/data-tab=/g) || []).length === 4, 'exactly 4 bottom tabs (library/map/prosody/search)');
ok(indexHtml.includes('data-tab="map"') && indexHtml.includes('js/places.js'), 'map tab + places.js wired in index.html');

/* places map data: every place occurs in its verse, by construction */
require('/home/hatch/workspace/muallaqat-app/web/js/places.js');
const PLACES = window.PLACES;
ok(Array.isArray(PLACES) && PLACES.length === 52, 'places: ' + (PLACES || []).length + ' curated places (43 + 9 antara)');
let placesOk = 0;
const perPoet = {};
for (const pl of PLACES) {
  perPoet[pl.poem] = (perPoet[pl.poem] || 0) + 1;
  const p = POEMS.find(x => x.id === pl.poem);
  const v = p && p.verses.find(x => x.n === pl.verse);
  const inVerse = v && strip(v.sadr + ' ' + v.ajuz).includes(strip(pl.match || pl.name));
  const inBounds = pl.x >= 0 && pl.x <= 100 && pl.y >= 0 && pl.y <= 100;
  if (inVerse && inBounds) placesOk++;
  else console.log('  BAD PLACE', pl.name, pl.poem, pl.verse);
}
ok(placesOk === PLACES.length, 'every place name occurs in its verse text (' + placesOk + '/' + PLACES.length + ')');
ok(POEMS.every(p => perPoet[p.id] >= 2), 'every shipped poet has places: ' + JSON.stringify(perPoet));
ok(PLACES.every(pl => !('sadr' in pl) && !('ajuz' in pl)), 'places reference verses, never duplicate verse text');

// v2.2 poet-page visual fixes: vertical themes thread, solid tab bar,
// bottom clearance so page ends scroll fully above the fixed tabs.
const css = fs.readFileSync('/home/hatch/workspace/muallaqat-app/web/css/app.css', 'utf8');
ok(css.includes('.journey-list::before') && css.includes('.journey-step') &&
   !css.includes('.nodes{') && !css.includes('.node::'),
   'themes: vertical journey list, old horizontal nodes removed');
ok(/#main\{[^}]*padding:14px 18px calc\(132px \+ env\(safe-area-inset-bottom\)\)/.test(css),
   'main bottom padding clears fixed tab bar on every screen');
ok(!/--bar:rgba/.test(css), 'tab bar background solid (no ghost text showing through)');

// search normalisation ignores diacritics + hamza variants
ok(strip('قِفَا نَبْكِ').includes(strip('قفا')), 'search strip matches unvocalized query');
ok(strip('أمِنْ أُمّ أوْفَى').includes(strip('ام اوفى')), 'search strip hamza-insensitive');

// prosody engine still confirms exact verses
let exactOk = 0, exactTotal = 0;
for (const p of POEMS) for (const v of p.verses) if (v.scan === 'exact') {
  exactTotal++;
  const r = Prosody.analyze(v.sadr + ' ◆ ' + v.ajuz);
  if (r.exact.length) exactOk++;
}
console.log('  exact-scan verses re-analyzed:', exactOk + '/' + exactTotal, '(spell-corrected display text may differ from raw)');
ok(exactOk >= exactTotal - 3, 'prosody exact analysis intact');

/* verse card (v3.1): layout math + approved-design guards */
eval(extract('fitSize').replace('function fitSize', 'global.fitSize = function'));
const fakeCtx = { font: '', measureText(t) {
  const size = parseInt(this.font.match(/(\d+)px/)[1], 10);
  return { width: String(t).length * size * 0.34 };
} };
ok(fitSize(fakeCtx, 'هَلْ غَادَرَ الشّعَرَاءُ مِنْ مُتَرَدَّمِ', 'Scheherazade', 700, 66, 940) === 66,
   'card fit: antara opening hemistich stays at 66px');
const longHemi = POEMS.flatMap(p => p.verses.flatMap(v => [v.sadr, v.ajuz]))
  .sort((a, b) => b.length - a.length)[0];
const longSize = fitSize(fakeCtx, longHemi, 'Scheherazade', 700, 66, 940);
ok(longSize < 66 && longSize >= 30 &&
   fakeCtx.measureText(longHemi).width <= 940,
   'card fit: longest hemistich (' + longHemi.length + ' chars) shrinks to ' + longSize + 'px within 940px');
const drawSrc = extract('drawCard');
ok(!drawSrc.includes('strokeRect'), 'card: no gold frame/border drawn');
ok(drawSrc.includes('rgba(10,14,34,0.28)') && drawSrc.includes("'#e8c46a'") &&
   drawSrc.includes("'#fcf3da'") && drawSrc.includes('ArefRuqaa') && drawSrc.includes('Scheherazade'),
   'card: darkened bg + gold/cream text + app fonts');
ok(!drawSrc.includes('الزوزني') && !drawSrc.includes('٥٩٤'),
   'card: no subtitle or verse-count text in draw code');
const bgStat = fs.statSync('/home/hatch/workspace/muallaqat-app/web/img/card-bg.jpg');
ok(bgStat.size > 50000 && bgStat.size < 450000,
   'card background asset present, ' + Math.round(bgStat.size / 1024) + 'KB (<450KB)');
ok(src.includes("img/card-bg.jpg") && src.includes('Android.shareImage') && src.includes('Android.saveImage'),
   'card wiring: local bg asset + share/save bridge calls');
const mainJava = fs.readFileSync('/home/hatch/workspace/muallaqat-app/app/src/com/ahmed/muallaqat/MainActivity.java', 'utf8');
ok(mainJava.includes('shareImage') && mainJava.includes('saveImage') &&
   mainJava.includes('SDK_INT < 29') && mainJava.includes('Pictures/أطلال'),
   'bridge: shareImage + MediaStore save guarded to Android 10+');
const manifest = fs.readFileSync('/home/hatch/workspace/muallaqat-app/app/AndroidManifest.xml', 'utf8');
ok(manifest.includes('CardFileProvider') && !manifest.includes('uses-permission'),
   'manifest: card provider declared, still zero permissions');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
