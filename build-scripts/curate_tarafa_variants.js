// Hand pass over the automatic candidates, in three steps:
//  1. drop word split/join artifacts: the witness's tokens concatenate to the base token or
//     the reverse, so nothing was read differently;
//  2. drop witness lines that stop short (the extraction lost the tail of the hemistich);
//  3. drop a witness token that is plainly broken in the digital copy (a lost or doubled
//     letter, which is a transcription fault, not a reading). Each one is listed below.
// Everything left is quoted from both texts exactly as they print it.
const fs = require('fs');
const base = JSON.parse(fs.readFileSync('/tmp/src/tarafa.json', 'utf8'));
const auto = JSON.parse(fs.readFileSync('/tmp/src/tarafa_variants_auto.json', 'utf8'));

const norm = s => s.replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');

// tokens broken in التبريزي's digital copy
const BROKEN = {
  'وَلَكِننْ': 'نون مكرّرة في النسخة الرقمية',
  'فِيِمَا': 'سقطت الهاء من «فيهما» في النسخة الرقمية',
  'بِمِضْدِ': 'سقطت العين من «بمعضد» في النسخة الرقمية',
  'لَمَيْهِمْ': 'تحريف في النسخة الرقمية (الصواب: لديهم)'
};

const kept = [], dropped = [];
for (const d of auto.WORD_DIFFS) {
  const bw = base[d.n].verse.trim().split(/\s+/);
  const ww = d.wit.trim().split(/\s+/);
  if (ww.length < bw.length - 2) { dropped.push({ n: d.n, why: '\u0633\u0637\u0631 \u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a \u0645\u0642\u0637\u0648\u0639' }); continue; }

  let dels = d.ops.filter(o => o[0] === 'del').map(o => o[1]);
  let ins = d.ops.filter(o => o[0] === 'ins').map(o => o[1]);

  // token-level split/join artifacts: one side's token equals two or more of the other side's
  const dropSplit = () => {
    for (let a = 0; a < ins.length; a++) {
      for (let len = 2; len <= 3 && a + len <= ins.length; len++) {
        const joined = norm(ins.slice(a, a + len).join(''));
        const bi = dels.findIndex(x => norm(x) === joined && x.length >= 4);
        if (bi >= 0) { dels.splice(bi, 1); ins.splice(a, len); return true; }
      }
    }
    for (let a = 0; a < dels.length; a++) {
      for (let len = 2; len <= 3 && a + len <= dels.length; len++) {
        const joined = norm(dels.slice(a, a + len).join(''));
        const ii = ins.findIndex(x => norm(x) === joined && x.length >= 4);
        if (ii >= 0) { ins.splice(ii, 1); dels.splice(a, len); return true; }
      }
    }
    return false;
  };
  let guard = 0;
  while (dropSplit() && guard++ < 6) dropped.push({ n: d.n, why: '\u062a\u0642\u0637\u064a\u0639 \u0643\u0644\u0645\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629' });

  const brokenIns = ins.filter(t => BROKEN[t]);
  if (brokenIns.length) { dropped.push({ n: d.n, why: BROKEN[brokenIns[0]], detail: brokenIns.join(' / ') }); continue; }
  if (!dels.length && !ins.length) continue;
  kept.push({ n: d.n, page: d.page, dels, ins, base: d.base, wit: d.wit });
}

console.log('candidates', auto.WORD_DIFFS.length, '| verses kept', kept.length, '| difference lines', kept.length);
console.log('dropped', dropped.length);
dropped.forEach(x => console.log('  #' + x.n, x.why, x.detail || ''));
fs.writeFileSync('/tmp/src/tarafa_variants_kept.json', JSON.stringify(kept, null, 1));
