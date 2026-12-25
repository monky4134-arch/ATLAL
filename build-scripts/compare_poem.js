// Automatic first pass: compare الزوزني's verse with التبريزي's line for every aligned pair.
// Output is a candidate list for hand review, not a finished variant list.
const fs = require('fs');
const slug = process.argv[2];
const base = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_base.json', 'utf8'));
const wit = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_tab.json', 'utf8'));
const al = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_align.json', 'utf8'));

const H = /[\u064B-\u0652\u0670\u0653-\u0655\u0640]/g;
const skel = s => s.replace(H, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');

function words(s) {
  return s.split(/\s+/).map(w => ({ raw: w, s: skel(w) })).filter(w => w.s);
}

function lcsWords(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    dp[i][j] = a[i - 1].s === b[j - 1].s ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const ops = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (a[i - 1].s === b[j - 1].s) { i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) { ops.push(['del', a[i - 1].raw]); i--; }
    else { ops.push(['ins', b[j - 1].raw]); j--; }
  }
  while (i > 0) { ops.push(['del', a[i - 1].raw]); i--; }
  while (j > 0) { ops.push(['ins', b[j - 1].raw]); j--; }
  return ops.reverse();
}

const WORD_DIFFS = [], HARAKA_DIFFS = [];
for (const p of al.pairs) {
  const b = base[p.base], w = wit[p.wit];
  if (!b || !w) continue;
  const bw = words(b.verse), ww = words(w.text);
  if (skel(b.verse) !== skel(w.text)) {
    WORD_DIFFS.push({ n: p.base, page: w.page, ops: lcsWords(bw, ww), base: b.verse, wit: w.text });
  } else {
    // same skeleton: compare harakat letter by letter
    const bl = [...b.verse].filter(c => /[\u0621-\u064A\u064B-\u0652\u0670]/.test(c));
    const wl = [...w.text].filter(c => /[\u0621-\u064A\u064B-\u0652\u0670]/.test(c));
    if (bl.join('') !== wl.join('')) {
      // find first and count of differing positions
      const diffs = [];
      const len = Math.min(bl.length, wl.length);
      for (let k = 0; k < len; k++) if (bl[k] !== wl[k]) diffs.push(k);
      HARAKA_DIFFS.push({ n: p.base, page: w.page, count: diffs.length + Math.abs(bl.length - wl.length), base: b.verse, wit: w.text });
    }
  }
}

console.log('pairs compared:', al.pairs.length);
console.log('wording differences (candidate):', WORD_DIFFS.length);
WORD_DIFFS.forEach(d => {
  const dels = d.ops.filter(o => o[0] === 'del').map(o => o[1]);
  const ins = d.ops.filter(o => o[0] === 'ins').map(o => o[1]);
  console.log('\n#' + d.n, '(ص' + (d.page - 11) + ')');
  console.log('  B:', d.base);
  console.log('  W:', d.wit);
  console.log('  -', dels.join(' / '), ' +', ins.join(' / '));
});
console.log('\nharakat-only differences (candidate):', HARAKA_DIFFS.length);
HARAKA_DIFFS.forEach(d => console.log('  #' + d.n, '(ص' + (d.page - 11) + ')', d.count, 'positions'));
fs.writeFileSync('/tmp/src/' + slug + '_variants_auto.json', JSON.stringify({ WORD_DIFFS, HARAKA_DIFFS }, null, 1));
