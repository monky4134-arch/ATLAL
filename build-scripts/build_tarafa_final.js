// Final data for طرفة's mu'allaqa.
// Text: الزوزني as printed. No harakat are supplied from another edition here — the
// completion experiment changed which verses fit the metre, so it is not applied silently.
// Variants: التبريزي, quoted from both sides, with his page.
const fs = require('fs');
const P = require('../js/prosody.js');
const Z = JSON.parse(fs.readFileSync('/tmp/src/tarafa.json', 'utf8'));
const kept = JSON.parse(fs.readFileSync('/tmp/src/tarafa_variants_kept.json', 'utf8'));
const T = P.METERS.find(m => m.name === 'الطويل');

const clean = s => s.replace(/\s+/g, ' ').trim();
const close = s => (s.endsWith('1') ? s + '0' : s);
function match(d, slots) { function w(pos, i) { if (i === slots.length) return pos === d.length; for (const p of slots[i]) if (d.substr(pos, p.length) === p && w(pos + p.length, i + 1)) return true; return false; } return w(0, 0); }
function scans(text) {
  for (const v of P.digitVariants(text)) {
    const d = v.digits;
    for (let k = 14; k <= d.length - 14; k++) if (match(close(d.slice(0, k)), T.sadr) && match(close(d.slice(k)), T.ajuz)) return { k, sadr: close(d.slice(0, k)), ajuz: close(d.slice(k)) };
  }
  return null;
}

// ghareeb extraction: «term: meaning» segments out of الزوزني's own glossary paragraph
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
  const baseVerse = clean(v.verse.replace(/\s*\.{3,}\s*/, ' ◆ '));
  const halves = baseVerse.split(' ◆ ');
  const sadr = (halves[0] || '').trim(), ajuz = (halves[1] || '').trim();
  const hit = scans(sadr + ' ' + ajuz);
  const sharh = clean(v.sharh.join(' '));
  const ghareeb = clean(v.ghareeb.join(' '));
  const g = gloss(ghareeb, sharh);
  const variants = (VAR[n] || []).map(k => {
    const bWords = k.base.trim().split(/\s+/);
    return 'لفظًا — الأصل: «' + k.dels.join('»، «') + '» · عند التبريزي ص' + k.page + ': «' + k.ins.join('»، «') + '»';
  });
  verses.push({
    n, page: v.page - 10, sadr, ajuz,
    sharh: sharh || undefined,
    ghareeb: ghareeb || undefined,
    gloss: g.length ? g : undefined,
    scan: hit ? 'exact' : 'unresolved',
    prov: 'الزوزني، الشاملة، ص' + (v.page - 10),
    variants: variants.length ? variants : undefined,
    variantsFull: (VAR[n] || []).map(k => ({ base: k.base, wit: k.wit, page: k.page }))
  });
});

// \u0627\u0644\u0628\u064a\u062a\u0627\u0646 \u0627\u0644\u0633\u0627\u0642\u0637\u0627\u0646 \u0645\u0646 \u0646\u0633\u062e\u0629 \u0627\u0644\u0634\u0627\u0645\u0644\u0629: \u064a\u064f\u062f\u062e\u0644\u0627\u0646 \u0645\u0646 \u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a\u060c \u0645\u0639\u0644\u0646\u064a\u0646 \u0641\u064a \u0627\u0644\u0628\u064a\u062a \u0646\u0641\u0633\u0647
const BORROWED = [
  { n: 21, page: 67, text: '\u0643\u064e\u0623\u064e\u0646\u064e\u0651 \u0643\u0650\u0646\u064e\u0627\u0633\u064e\u064a\u0652 \u0636\u064e\u0627\u0644\u064e\u0629\u064d \u064a\u064e\u0643\u0646\u064f\u0641\u064e\u0627\u0646\u0650\u0647\u064e\u0627 ... \u0648\u0623\u064e\u0637\u0652\u0631\u064e \u0642\u0650\u0633\u0650\u064a\u0650\u0651 \u062a\u064e\u062d\u0652\u062a \u0635\u064f\u0644\u0652\u0628\u064d \u0645\u064f\u0624\u064e\u064a\u0651\u064e\u062f\u0650' },
  { n: 22, page: 67, text: '\u0644\u064e\u0647\u064e\u0627 \u0645\u0650\u0631\u0641\u064e\u0642\u064e\u0627\u0646\u0650 \u0623\u064e\u0641\u062a\u064e\u0644\u064e\u0627\u0646\u0650 \u0643\u0623\u064e\u0646\u0651\u064e\u0645\u064e\u0627 ... \u062a\u064e\u0645\u064f\u0631\u0651\u064f \u0628\u0650\u0633\u064e\u0644\u0652\u0645\u064e\u0649\u064e \u062f\u064e\u0627\u0644\u062c \u0645\u064f\u062a\u064e\u0634\u064e\u062f\u0651\u0650\u062f\u0650' }
];
BORROWED.forEach(b => {
  const parts = b.text.split(/\s*\.{3,}\s*/);
  const sadr = (parts[0] || '').trim(), ajuz = (parts[1] || '').trim();
  const hit = scans(sadr + ' ' + ajuz);
  verses.push({
    n: b.n, page: b.page, sadr, ajuz,
    sharh: undefined, ghareeb: undefined, gloss: undefined,
    scan: hit ? 'exact' : 'unresolved',
    prov: '\u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a\u060c \u0634\u0631\u062d \u0627\u0644\u0642\u0635\u0627\u0626\u062f \u0627\u0644\u0639\u0634\u0631\u060c \u0635' + b.page,
    borrowed: '\u0633\u0642\u0637 \u0647\u0630\u0627 \u0627\u0644\u0628\u064a\u062a \u0645\u0646 \u0646\u0633\u062e\u0629 \u0627\u0644\u0634\u0627\u0645\u0644\u0629 \u0644\u0644\u0632\u0648\u0632\u0646\u064a (\u062a\u0643\u0631\u0627\u0631 \u0635\u0669\u0667 \u0645\u0643\u0627\u0646 \u0635\u0669\u0668)\u060c \u0641\u0646\u0635\u0651\u0647 \u0645\u0646 \u0637\u0628\u0639\u0629 \u0627\u0644\u062a\u0628\u0631\u064a\u0632\u064a\u060c \u0648\u0627\u0644\u062d\u0631\u0648\u0641 \u0643\u0645\u0627 \u064a\u0637\u0628\u0639\u0647\u0627.'
  });
});
verses.sort((a, b) => a.n - b.n);

const ex = verses.filter(v => v.scan === 'exact');
const meta = {
  title: 'معلقة طرفة بن العبد',
  poet: 'طرفة بن العبد البكري',
  meter: 'الطويل',
  count: verses.length,
  base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
  baseNote: 'الحروف والحركات كلها للزوزني. لم تُضف حركة من طبعة أخرى.',
  sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
  exact: ex.length,
  missingPages: 'البيتان ٢١ و٢٢ ساقطان من نسخة الشاملة (تكرار ص٩٧ مكان ص٩٨)، ونصّهما عند التبريزي ص٥٥–٥٦.'
};
console.log('verses', verses.length, '| exact', ex.length, '| with sharh', verses.filter(v => v.sharh).length,
  '| with ghareeb', verses.filter(v => v.ghareeb).length, '| with gloss', verses.filter(v => v.gloss).length,
  '| with variants', verses.filter(v => v.variants).length, 'variant lines', kept.length);
console.log('exact verses:', ex.map(v => v.n).join(','));
fs.writeFileSync('/tmp/src/tarafa_poem.json', JSON.stringify({ meta, verses }, null, 1));
