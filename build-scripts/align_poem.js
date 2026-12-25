// Align الزوزني's numbered verses (base) with التبريزي's parenthesised lines (witness).
// Monotonic DP alignment on the consonant skeleton: harakat, alef forms and final vowels are
// normalised away for matching only. The stored text is never normalised.
const fs = require('fs');
const slug = process.argv[2];
const base = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_base.json', 'utf8'));
const wit = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_tab.json', 'utf8'));

const HARAKAT = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function norm(s) {
  return s.replace(HARAKAT, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A]/g, '');
}
function sim(a, b) {
  const A = norm(a), B = norm(b);
  if (!A || !B) return 0;
  // LCS length over characters
  const n = A.length, m = B.length;
  if (Math.abs(n - m) > Math.max(n, m) * 0.45) return 0;
  let prev = new Array(m + 1).fill(0), cur = new Array(m + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cur[j] = A[i - 1] === B[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[m] / Math.max(n, m);
}

const baseNums = Object.keys(base).map(Number).sort((a, b) => a - b).filter(n => base[n].verse);
const N = baseNums.length, M = wit.length;
const GAP = -0.35;
const score = [];
for (let i = 0; i < N; i++) {
  score.push([]);
  for (let j = 0; j < M; j++) score[i].push(sim(base[baseNums[i]].verse, wit[j].text));
}
// dp[i][j] = best score aligning first i base verses with first j witness lines
const dp = [], back = [];
for (let i = 0; i <= N; i++) { dp.push(new Array(M + 1).fill(0)); back.push(new Array(M + 1).fill('')); }
for (let i = 1; i <= N; i++) { dp[i][0] = dp[i - 1][0] + GAP; back[i][0] = 'up'; }
for (let j = 1; j <= M; j++) { dp[0][j] = dp[0][j - 1] + GAP; back[0][j] = 'left'; }
for (let i = 1; i <= N; i++) {
  for (let j = 1; j <= M; j++) {
    const diag = dp[i - 1][j - 1] + (score[i - 1][j - 1] >= 0.5 ? score[i - 1][j - 1] : -1e6);
    const up = dp[i - 1][j] + GAP;
    const left = dp[i][j - 1] + GAP;
    let best = diag, b = 'diag';
    if (up > best) { best = up; b = 'up'; }
    if (left > best) { best = left; b = 'left'; }
    dp[i][j] = best; back[i][j] = b;
  }
}
let i = N, j = M; const pairs = []; const orderDiff = [];
while (i > 0 && j > 0) {
  const b = back[i][j];
  if (b === 'diag') { pairs.push([baseNums[i - 1], j - 1, score[i - 1][j - 1]]); i--; j--; }
  else if (b === 'up') i--; else j--;
}
pairs.reverse();
// second pass: editions do not always print the verses in the same order, so an unmatched
// verse may still have its line sitting elsewhere in the witness. Take the best unused line
// with a strong score and mark it as out of order; the order stays التبريزي's, quoted as his.
const usedWitSet = new Set(pairs.map(p => p[1]));
const matched0 = new Set(pairs.map(p => p[0]));
for (let bi = 0; bi < N; bi++) {
  const num = baseNums[bi];
  if (matched0.has(num)) continue;
  let bestJ = -1, bestS = 0;
  for (let j = 0; j < M; j++) {
    if (usedWitSet.has(j)) continue;
    if (score[bi][j] > bestS) { bestS = score[bi][j]; bestJ = j; }
  }
  if (bestJ >= 0 && bestS >= 0.8) {
    pairs.push([num, bestJ, bestS]);
    usedWitSet.add(bestJ);
    orderDiff.push({ base: num, wit: bestJ });
    matched0.add(num);
  }
}
pairs.sort((a, b) => a[0] - b[0]);

const matched = new Set(pairs.map(p => p[0]));
const unmatchedBase = baseNums.filter(n => !matched.has(n));
const usedWit = new Set(pairs.map(p => p[1]));
const unusedWit = wit.map((w, k) => k).filter(k => !usedWit.has(k));
console.log('base verses:', N, ' witness lines:', M);
console.log('matched:', pairs.length, ' base unmatched:', unmatchedBase.join(',') || 'none');
console.log('matched out of order:', orderDiff.length, orderDiff.map(x => 'base ' + x.base).join(', '));
console.log('witness lines unused:', unusedWit.length);
const weak = pairs.filter(p => p[2] < 0.75);
console.log('weak matches (<0.75):', weak.length);
weak.forEach(p => console.log('  base', p[0], p[2].toFixed(2), '\n    B:', base[p[0]].verse.slice(0, 80), '\n    W:', wit[p[1]].text.slice(0, 80)));
const gaps = [];
for (let n = 1; n <= Math.max(...baseNums); n++) if (!base[n] || !base[n].verse) gaps.push(n);
console.log('base numbers with no verse line:', gaps.join(',') || 'none');
// show what the witness offers around the gap
for (const g of gaps) {
  const before = pairs.filter(p => p[0] < g).slice(-1)[0];
  const after = pairs.filter(p => p[0] > g)[0];
  const lo = before ? before[1] : 0, hi = after ? after[1] : M - 1;
  console.log('\nwitness lines between base', g - 1, 'and', g + 1, '=>', JSON.stringify(wit.slice(lo + 1, hi).map(w => w.text)));
}
fs.writeFileSync('/tmp/src/' + slug + '_align.json', JSON.stringify({ pairs: pairs.map(p => ({ base: p[0], wit: p[1], sim: +p[2].toFixed(3) })), unmatchedBase, unusedWit, orderDiff }, null, 1));
