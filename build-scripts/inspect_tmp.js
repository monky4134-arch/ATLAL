const fs=require('fs'),path=require('path');
const src=fs.readFileSync(__dirname+'/build_z2.js','utf8');
const header=src.slice(0,src.indexOf('function transfer('));
const mod={exports:{}};new Function('require','module','exports','__dirname',header+'\nmodule.exports={scans,letters,norm,stripW,MARKS};')(require,mod,mod.exports,'/workspace/app/build');
const {scans,letters,norm,stripW,MARKS}=mod.exports;
const F=JSON.parse(fs.readFileSync('/tmp/src/final.json','utf8'));
const TB=JSON.parse(fs.readFileSync('/tmp/src/tabrizi_verses.json','utf8'));
function tm(base,wit){const bl=letters(base);if(bl.map(norm).join('')!==stripW(wit))return null;const out=[];let bi=0;
 for(const ch of wit){if(MARKS.test(ch)){if(out.length)out[out.length-1]+=ch;continue;}if(ch==='\u0640')continue;out.push(bl[bi]||ch);bi++;}
 return bi===bl.length?out.join(''):null;}
const strip=s=>s.replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\u0621-\u064A\s]/g,'').replace(/\s+/g,' ').trim();
const words=s=>strip(s).split(' ').filter(Boolean);
[16,33,44,67,68,81].forEach(n=>{
  const v=F.verses.find(x=>x.n===n);
  const bw=words(v.sadr+' '+v.ajuz);
  let best=null,bs=0;
  TB.forEach(t=>{const tw=words(t.sadr+' '+t.ajuz),setT=new Set(tw);const sc=bw.filter(w=>setT.has(w)).length/Math.max(bw.length,tw.length);if(sc>bs){bs=sc;best=t;}});
  const tabWords=(best.sadr+' '+best.ajuz).split(/\s+/);
  const ch=[];
  const fix=txt=>txt.split(/\s+/).map(w=>{const sw=stripW(w);const c=tabWords.filter(t=>stripW(t)===sw);
    if(c.length!==1)return w;const t=tm(w,c[0]);if(!t||t===w)return w;ch.push(w+' → '+t);return t;}).join(' ');
  const ns=fix(v.sadr),na=fix(v.ajuz);
  console.log('v'+n+' ('+v.scan+')  '+v.sadr+' ◆ '+v.ajuz);
  console.log('   changes: '+ch.join(' | '));
  console.log('   new sadr: '+ns);
});
