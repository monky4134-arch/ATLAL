// Generic final build for one mu'allaqa from الزوزني + التبريزي, same rules as طرفة:
// base text as printed, no haraka added from another edition, variants quoted both sides.
const fs = require('fs');
const P = require('../js/prosody.js');
const slug = process.argv[2];
const Z = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_base.json', 'utf8'));
const kept = JSON.parse(fs.readFileSync('/tmp/src/' + slug + '_variants_kept.json', 'utf8'));
const METRE = { zuhair: 'الطويل', labid: 'الكامل' }[slug];
const T = P.METERS.find(m => m.name === METRE);
const clean = s => s.replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) { function w(pos, i) { if (i === slots.length) return pos === d.length; for (const p of slots[i]) if (d.substr(pos, p.length) === p && w(pos + p.length, i + 1)) return true; return false; } return w(0, 0); }
function scans(text) {
  for (const v of P.digitVariants(text)) {
    const d = v.digits;
    for (let k = 14; k <= d.length - 14; k++) if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) return true;
  }
  return false;
}
function gloss(ghareeb, sharh) {
  const segs = (ghareeb + ' ' + sharh).split(/[؛.]/);
  const out = [];
  segs.forEach(s => {
    const m = s.match(/^\s*([\u0621-\u064A\u064B-\u0652\s]{2,28}?)\s*:\s*(.{6,150})$/);
    if (!m) return;
    const k = clean(m[1]), v = clean(m[2]);
    if (k.split(' ').length > 4) return;
    if (out.some(o => o[0] === k)) return;
    out.push([k, v]);
  });
  return out.slice(0, 6);
}
const VAR = {};
kept.forEach(k => { (VAR[k.n] = VAR[k.n] || []).push(k); });
const verses = [];
const nums = Object.keys(Z).map(Number).sort((a, b) => a - b).filter(n => Z[n].verse);
nums.forEach(n => {
  const v = Z[n];
  const bv = clean(v.verse.replace(/\s*\.{3,}\s*/, ' ◆ '));
  const h = bv.split(' ◆ ');
  const sadr = (h[0] || '').trim(), ajuz = (h[1] || '').trim();
  const sharh = clean(v.sharh.join(' ')), ghareeb = clean(v.ghareeb.join(' '));
  const g = gloss(ghareeb, sharh);
  const variants = (VAR[n] || []).map(k => 'لفظًا — الأصل: «' + k.dels.join('»، «') + '» · عند التبريزي ص' + k.page + ': «' + k.ins.join('»، «') + '»');
  verses.push({
    n, page: v.page - 10, sadr, ajuz,
    sharh: sharh || undefined, ghareeb: ghareeb || undefined,
    gloss: g.length ? g : undefined,
    scan: scans(sadr + ' ' + ajuz) ? 'exact' : 'unresolved',
    prov: 'الزوزني، الشاملة، ص' + (v.page - 10),
    variants: variants.length ? variants : undefined
  });
});
const ex = verses.filter(v => v.scan === 'exact');
const META = {
  zuhair: { id: 'zuhair', short: 'زهير', title: 'معلقة زهير بن أبي سلمى', poet: 'زهير بن أبي سلمى المزني', meter: 'الطويل' },
  labid: { id: 'labid', short: 'لبيد', title: 'معلقة لبيد بن ربيعة', poet: 'لبيد بن ربيعة العامري', meter: 'الكامل' }
}[slug];
const meta = Object.assign(META, {
  count: verses.length,
  base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
  baseNote: 'الحروف والحركات كلها للزوزني. لم تُضف حركة من طبعة أخرى.',
  sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
  exact: ex.length
});
console.log(slug, '| verses', verses.length, '| exact', ex.length, '| sharh', verses.filter(v => v.sharh).length,
  '| ghareeb', verses.filter(v => v.ghareeb).length, '| gloss', verses.filter(v => v.gloss).length,
  '| variants', verses.filter(v => v.variants).length);
fs.writeFileSync('/tmp/src/' + slug + '_poem.json', JSON.stringify({ meta, verses }, null, 1));
