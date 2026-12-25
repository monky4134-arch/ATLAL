// Hand pass over the automatic candidates, in three steps:
//  1. drop word split/join artifacts: the witness's tokens concatenate to the base token or
//     the reverse, so nothing was read differently;
//  2. drop witness lines that stop short (the extraction lost the tail of the hemistich);
//  3. drop a witness token that is plainly broken in the digital copy (a lost or doubled
//     letter, which is a transcription fault, not a reading). Each one is listed below.
// Everything left is quoted from both texts exactly as they print it.
const fs = require('fs');
const slug = process.argv[2];
const base = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_base.json', 'utf8'));
const auto = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_variants_auto.json', 'utf8'));

const norm = s => s.replace(/[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');

// tokens broken in التبريزي's digital copy
const BROKEN = {
  'وَلَكِننْ': 'نون مكرّرة في النسخة الرقمية',
  'فِيِمَا': 'سقطت الهاء من «فيهما» في النسخة الرقمية',
  'بِمِضْدِ': 'سقطت العين من «بمعضد» في النسخة الرقمية',
  'لَمَيْهِمْ': 'تحريف في النسخة الرقمية (الصواب: لديهم)'
};

const EXPLICIT_DROP = {
  zuhair: {
    3: '\u0627\u062e\u062a\u0644\u0627\u0641 \u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u0627\u0644\u0623\u0631\u0621\u0627\u0645 / \u0627\u0644\u0622\u0631\u0627\u0645)',
    18: '\u0643\u0644\u0645\u0629 \u0645\u062d\u0631\u0651\u0641\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629 (\u0630\u064f\u0650\u064a\u064a\u0652\u0627\u0646)',
    33: '\u0627\u062e\u062a\u0644\u0627\u0641 \u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u064a\u0624\u0627\u062a\u064a / \u064a\u0648\u0627\u062a\u064a)',
    38: '\u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a \u064a\u0633\u0642\u0637 \u0643\u0644\u0645\u0629 \u0645\u0646 \u0627\u0644\u0639\u062c\u0632 (\u064a\u064f\u0628\u0652\u062f\u064e)',
    47: '\u0627\u062e\u062a\u0644\u0627\u0641 \u0636\u0628\u0637 \u0641\u064a \u0627\u0644\u0643\u0644\u0645\u0629 \u0646\u0641\u0633\u0647\u0627 (\u0639\u0645\u0650\u064a / \u0639\u0645\u0650) \u0644\u0627 \u0642\u0631\u0627\u0621\u0629 \u0645\u062e\u062a\u0644\u0641\u0629'
  },
  labid: {
    9: '\u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u0646\u0626\u0648\u0631 / \u0646\u0624\u0648\u0631)',
    14: '\u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u0623\u0631\u0622\u0645 / \u0623\u0631\u0621\u0627\u0645)',
    28: '\u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u062c\u0632\u0621 / \u062c\u0632\u0622)',
    70: '\u0631\u0633\u0645 \u0627\u0644\u0647\u0645\u0632\u0629 \u0641\u0642\u0637 (\u063a\u0631\u0628\u0627\u0626\u0647\u0627 / \u063a\u0631\u0628\u0627\u0624\u0647\u0627)',
    17: '\u0643\u0644\u0645\u0629 \u0645\u062d\u0631\u0651\u0641\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629 (\u0623\u0636\u0647\u0644)',
    26: '\u0643\u0644\u0645\u0629 \u0645\u062d\u0631\u0651\u0641\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629 (\u0645\u062c\u0651\u062c\u0627)',
    39: '\u0643\u0644\u0645\u0629 \u0645\u062d\u0631\u0651\u0641\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629 (\u0645\u0646\u0647\u0644)',
    56: '\u0643\u0644\u0645\u0629 \u0645\u062d\u0631\u0651\u0641\u0629 \u0641\u064a \u0627\u0644\u0646\u0633\u062e\u0629 \u0627\u0644\u0631\u0642\u0645\u064a\u0629 (\u064a\u0639\u0636)',
    41: '\u0627\u062e\u062a\u0644\u0627\u0641 \u0625\u0639\u0631\u0627\u0628\u064a \u0641\u064a \u0627\u0644\u0643\u0644\u0645\u0629 \u0646\u0641\u0633\u0647\u0627 (\u0645\u062a\u0648\u0627\u062a\u0631 / \u0645\u062a\u0648\u0627\u062a\u0631\u0627)',
    61: '\u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a \u064a\u0633\u0642\u0637 \u0643\u0644\u0645\u0629 \u0645\u0646 \u0627\u0644\u0639\u062c\u0632'
  }
};
const kept = [], dropped = [];
for (const d of auto.WORD_DIFFS) {
  const ex = (EXPLICIT_DROP[slug] || {})[d.n];
  if (ex) { dropped.push({ n: d.n, why: ex }); continue; }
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
fs.writeFileSync('/tmp/src/' + slug + '_variants_kept.json', JSON.stringify(kept, null, 1));
