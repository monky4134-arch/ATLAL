const fs = require('fs');
const P = require('../js/prosody.js');
const raw = JSON.parse(fs.readFileSync('/tmp/src/diwanarab_parsed.json', 'utf8'));
const scan = JSON.parse(fs.readFileSync('/tmp/src/scan2.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');
const clean = s => s.replace(/[\u200b-\u200f\u0640]/g, '').replace(/\s+/g, ' ').trim();
const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\u0621-\u064A]/g,'');

// Johnson verses
const john = fs.readFileSync('/tmp/src/primary.txt','utf8').split('\n').map(l=>l.trim())
  .filter(l => /^\d+\s/.test(l) && l.includes('◆'))
  .map(l => ({ n: +l.match(/^\d+/)[0], text: l.replace(/^\d+\s+/,'').replace('◆',' ') }));

// simple DP alignment of word lists
function alignWords(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({length:n+1},()=>new Array(m+1).fill(0));
  const cost = (x,y) => (x===y?0:(x.startsWith(y)||y.startsWith(x)?1:2));
  for (let i=1;i<=n;i++) dp[i][0]=i*2;
  for (let j=1;j<=m;j++) dp[0][j]=j*2;
  for (let i=1;i<=n;i++) for (let j=1;j<=m;j++)
    dp[i][j] = Math.min(dp[i-1][j-1]+cost(a[i-1],b[j-1]), dp[i-1][j]+2, dp[i][j-1]+2);
  const pairs=[]; let i=n,j=m;
  while(i>0&&j>0){ const c=cost(a[i-1],b[j-1]);
    if(dp[i][j]===dp[i-1][j-1]+c){ pairs.push([i-1,j-1]); i--;j--; }
    else if(dp[i][j]===dp[i-1][j]+2){ pairs.push([i-1,-1]); i--; }
    else { pairs.push([-1,j-1]); j--; } }
  return pairs.reverse();
}
function dist(a,b){const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
function bestPattern(d, slots){
  // greedy: choose the combination minimising edit distance, via DP over slots
  let best={cost:Infinity,parts:[]};
  (function walk(pos,i,acc,cost){
    if(cost>=best.cost) return;
    if(i===slots.length){ const c=cost+Math.abs(d.length-pos); if(c<best.cost) best={cost:c,parts:acc.slice()}; return; }
    for(const pat of slots[i]){
      const take=Math.min(pat.length, d.length-pos);
      const seg=d.substr(pos,take);
      walk(pos+take,i+1,acc.concat(pat),cost+dist(seg,pat));
    }
  })(0,0,[],0);
  return best;
}

const rows=[];
raw.forEach((v,idx)=>{
  const s=scan[idx];
  if(s.status!=='unresolved') return;
  const text=clean(v.text);
  const d=P.toDigits(text).digits;
  // split guess: use half of the expected length from each side
  const half=Math.round(d.length/2);
  const a=d.slice(0,half), b=d.slice(half);
  const ba=bestPattern(a,T.sadr), bb=bestPattern(b,T.ajuz);
  // find divergence word index: walk words accumulating digits, find word covering position
  const words=text.split(' ');
  let acc=''; let pos=-1; const starts=[];
  words.forEach(w=>{ starts.push(acc.length); acc+=P.toDigits(w).digits; });
  const target=ba.parts.reduce((n,p)=>n+p.length,0);
  let wi=starts.findIndex((st,i)=> st<=target && target < (starts[i+1]??1e9));
  // best johnson verse
  const sv=strip(text).split(/\s+/).filter(Boolean);
  let bj=null,bs=0;
  john.forEach(j=>{ const jv=strip(j.text).split(/\s+/).filter(Boolean);
    const set=new Set(jv); const c=sv.filter(w=>set.has(w)).length; const sc=c/Math.max(sv.length,jv.length);
    if(sc>bs){bs=sc;bj=j;} });
  let jword='';
  if(bj){ const jv=bj.text.split(' '); const pairs=alignWords(sv, jv.map(strip));
    const p=pairs.find(([i,j])=>i===wi); if(p&&p[1]>=0) jword=jv[p[1]]; }
  rows.push({n:v.n, cost:ba.cost+bb.cost, word:words[wi]||'', johnson:jword, jn:bj?bj.n:0, score:+bs.toFixed(2)});
});
console.log('unresolved', rows.length);
rows.forEach(r=>console.log(String(r.n).padStart(2), 'd='+String(r.cost).padStart(2), 'word:', r.word.padEnd(16), '| johnson('+r.jn+'):', r.johnson));
