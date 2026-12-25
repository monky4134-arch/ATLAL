const fs = require('fs');
const T = JSON.parse(fs.readFileSync('/tmp/src/tabrizi_verses.json', 'utf8'));
const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));
const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A\s]/g, '').replace(/\s+/g, ' ').trim();
const words = s => strip(s).split(' ').filter(Boolean);
let matched = 0; const variants = [];
F.verses.forEach(v => {
  const bw = words(v.sadr + ' ' + v.ajuz);
  const setB = new Set(bw);
  let best = null, bestScore = 0;
  T.forEach(t => {
    const tw = words(t.sadr + ' ' + t.ajuz);
    const setT = new Set(tw);
    const common = bw.filter(w => setT.has(w)).length;
    const sc = common / Math.max(bw.length, tw.length);
    if (sc > bestScore) { bestScore = sc; best = t; }
  });
  if (!best || bestScore < 0.6) return;
  matched++;
  const tw = words(best.sadr + ' ' + best.ajuz);
  const setT = new Set(tw);
  const onlyBase = bw.filter(w => !setT.has(w));
  const onlyTab = tw.filter(w => !setB.has(w));
  if (onlyBase.length || onlyTab.length) {
    variants.push({ n: v.n, page: best.page, base: onlyBase.slice(0, 4), tabrizi: onlyTab.slice(0, 4), score: +bestScore.toFixed(2) });
  }
});
console.log('matched to Tabrizi:', matched, 'of', F.verses.length);
console.log('with letter differences:', variants.length);
variants.slice(0, 14).forEach(x => console.log(' ', x.n, '(ص' + x.page + ')', 'أصل:', x.base.join(' '), '| تبريزي:', x.tabrizi.join(' ')));
fs.writeFileSync('/tmp/src/tabrizi_variants.json', JSON.stringify(variants, null, 1));
