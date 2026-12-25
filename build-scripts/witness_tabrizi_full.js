// For the verses where Tabrizi's own vocalized text scans as الطويل, adopt his marks
// word by word (letters untouched, only where the letter skeleton matches exactly).
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'build_z2.js'),'utf8');
const header=src.slice(0,src.indexOf('function transfer('));
const mod={exports:{}};new Function('require','module','exports','__dirname',header+'\nmodule.exports={scans,letters,norm,stripW,MARKS};')(require,mod,mod.exports,__dirname);
const {scans,letters,norm,stripW,MARKS}=mod.exports;
const F=JSON.parse(fs.readFileSync('/tmp/src/final.json','utf8'));
const TB=JSON.parse(fs.readFileSync('/tmp/src/tabrizi_verses.json','utf8'));
const TARGET=[16,33,42,44,67,68,81];
function tm(base,wit){const bl=letters(base);if(bl.map(norm).join('')!==stripW(wit))return null;const out=[];let bi=0;
 for(const ch of wit){if(MARKS.test(ch)){if(out.length)out[out.length-1]+=ch;continue;}if(ch==='\u0640')continue;out.push(bl[bi]||ch);bi++;}
 return bi===bl.length?out.join(''):null;}
const strip=s=>s.replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\u0621-\u064A\s]/g,'').replace(/\s+/g,' ').trim();
const words=s=>strip(s).split(' ').filter(Boolean);
const out=[];
F.verses.filter(v=>TARGET.includes(v.n)).forEach(v=>{
  const bw=words(v.sadr+' '+v.ajuz),setB=new Set(bw);
  let best=null,bs=0;
  TB.forEach(t=>{const tw=words(t.sadr+' '+t.ajuz),setT=new Set(tw);const sc=bw.filter(w=>setT.has(w)).length/Math.max(bw.length,tw.length);if(sc>bs){bs=sc;best=t;}});
  if(!best)return;
  const tabWords=(best.sadr+' '+best.ajuz).split(/\s+/);
  let n=0;
  const fix=txt=>txt.split(/\s+/).map(w=>{const sw=stripW(w);const c=tabWords.filter(t=>stripW(t)===sw);
    if(c.length!==1)return w;const t=tm(w,c[0]);if(!t)return w;if(t!==w)n++;return t;}).join(' ');
  const ns=fix(v.sadr),na=fix(v.ajuz);
  const hit=scans(ns+' '+na);
  out.push({n:v.n,page:best.page,score:+bs.toFixed(2),changed:n,scans:!!hit,sadr:ns,ajuz:na,digits:hit?{sadr:hit.sadr,ajuz:hit.ajuz}:null,k:hit?hit.k:null,before:v.scan});
});
out.forEach(r=>console.log('v'+r.n,'ص'+r.page,'score',r.score,'words changed',r.changed,'→',r.scans?'SCANS':'no'));
const ok=out.filter(r=>r.scans&&r.before!=='exact');
console.log('would become confirmed:',ok.length, ok.map(r=>r.n).join(',')||'—');
if(process.argv.includes('--write')&&ok.length){
  ok.forEach(r=>{const v=F.verses.find(x=>x.n===r.n);v.sadr=r.sadr;v.ajuz=r.ajuz;v.scan='exact';v.digits=r.digits;v.k=r.k;delete v.note;
    v.filledBy=v.filledBy||{};v.filledBy['التبريزي']=(v.filledBy['التبريزي']||0)+r.changed;});
  fs.writeFileSync('/tmp/src/final.json',JSON.stringify(F,null,1));
  fs.writeFileSync('/workspace/app/js/data.js','window.POEM = '+JSON.stringify(F)+';\n');
  const ex=F.verses.filter(v=>v.scan==='exact').length;
  console.log('written. confirmed:',ex,'| not confirmed:',F.verses.length-ex);
}
