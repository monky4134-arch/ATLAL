// Completion layer for طرفة: fill harakat the base edition leaves unmarked,
// taking them only from التبريزي's aligned line, and only where the two words have
// the same letters. The base letters are never touched and base marks always win.
const fs = require('fs');
const base = JSON.parse(fs.readFileSync('/tmp/src/tarafa.json', 'utf8'));
const wit = JSON.parse(fs.readFileSync('/tmp/src/tab_t/verses.json', 'utf8'));
const al = JSON.parse(fs.readFileSync('/tmp/src/tarafa_align.json', 'utf8'));

const isMark = c => {
  const k = c.codePointAt(0);
  return (k >= 0x064B && k <= 0x0652) || k === 0x0653 || k === 0x0670 || (k >= 0x0654 && k <= 0x0658);
};
const skel = s => [...s].filter(c => !isMark(c) && c !== '\u0640').join('')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');

function splitWord(w) {
  const units = [];
  for (const c of w) {
    if (isMark(c)) { if (units.length) units[units.length - 1].marks += c; else units.push({ ch: '', marks: c }); }
    else units.push({ ch: c, marks: '' });
  }
  return units;
}
function mergeWord(bw, ww) {
  const bu = splitWord(bw).filter(u => u.ch), wu = splitWord(ww).filter(u => u.ch);
  if (bu.length !== wu.length) return { word: bw, added: 0 };
  if (bu.map(u => u.ch).join('') !== wu.map(u => u.ch).join('')) return { word: bw, added: 0 };
  let added = 0, out = '';
  for (let i = 0; i < bu.length; i++) {
    let marks = bu[i].marks;
    if (!marks && wu[i].marks) { marks = wu[i].marks; added++; }
    else if (marks && wu[i].marks && marks.indexOf('\u0651') < 0 && wu[i].marks.indexOf('\u0651') >= 0) {
      marks = '\u0651' + marks; added++;
    }
    out += bu[i].ch + marks;
  }
  return { word: out, added };
}

// word-level alignment by skeleton
function alignWords(a, b) {
  const A = a.map(w => skel(w)), B = b.map(w => skel(w));
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    dp[i][j] = A[i - 1] === B[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  const pairs = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (A[i - 1] === B[j - 1]) { pairs.push([i - 1, j - 1]); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
  }
  return pairs.reverse();
}

const out = {};
let totalAdded = 0, versesTouched = 0;
for (const p of al.pairs) {
  const v = base[p.base], w = wit[p.wit];
  if (!v || !w) continue;
  const bParts = v.verse.split(/\s*\.{3,}\s*/);
  const wParts = w.text.split(/\s*\.{3,}\s*/);
  const bWords = (bParts[0] + ' ' + (bParts[1] || '')).trim().split(/\s+/).filter(Boolean);
  const wWords = (wParts[0] + ' ' + (wParts[1] || '')).trim().split(/\s+/).filter(Boolean);
  const pairs = alignWords(bWords, wWords);
  let added = 0; const merged = bWords.slice();
  for (const [bi, wi] of pairs) {
    const r = mergeWord(bWords[bi], wWords[wi]);
    merged[bi] = r.word; added += r.added;
  }
  if (added) { versesTouched++; totalAdded += added; }
  out[p.base] = { merged: merged.join(' '), added, witPage: w.page };
}
console.log('aligned verses:', Object.keys(out).length, '| verses completed:', versesTouched, '| marks filled:', totalAdded);
fs.writeFileSync('/tmp/src/tarafa_merged.json', JSON.stringify(out, null, 1));

// re-run the analyser on the completed text
const Prosody = require('/workspace/app/js/prosody.js');
const nums = Object.keys(base).map(Number).sort((a, b) => a - b).filter(n => base[n].verse);
let before = 0, after = 0; const metersAfter = {}; const stillUn = [];
for (const n of nums) {
  const parts = base[n].verse.split(/\s*\.{3,}\s*/);
  if (parts.length < 2) continue;
  const r0 = Prosody.analyze(parts[0] + ' ◆ ' + parts[1]);
  if (r0.exact.length && new Set(r0.exact.map(e => e.meter)).size === 1) before++;
  const m = out[n];
  if (!m) { stillUn.push(n); continue; }
  const mp = m.merged.split(/\s+/);
  // rebuild halves: split merged at the same number of words as the base sadr
  const bsadr = parts[0].trim().split(/\s+/).length;
  const sadr = mp.slice(0, bsadr).join(' '), ajuz = mp.slice(bsadr).join(' ');
  const r = Prosody.analyze(sadr + ' ◆ ' + ajuz);
  if (r.exact.length && new Set(r.exact.map(e => e.meter)).size === 1) {
    after++; const nm = r.exact[0].meter; metersAfter[nm] = (metersAfter[nm] || 0) + 1;
  } else stillUn.push(n);
}
console.log('confirmed before completion:', before, '| after completion:', after);
console.log('meters after:', JSON.stringify(metersAfter));
console.log('still unresolved:', stillUn.length, stillUn.slice(0, 20).join(','));
