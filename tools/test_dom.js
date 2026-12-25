// Minimal DOM stub smoke test: run the real app.js for every screen/mode.
const fs = require('fs'), vm = require('vm');
const base = '/home/hatch/workspace/muallaqat-app/web/js/';
const dataSrc = fs.readFileSync(base + 'data.js', 'utf8');
const prosSrc = fs.readFileSync(base + 'prosody.js', 'utf8');
const placesSrc = fs.readFileSync(base + 'places.js', 'utf8');
const appSrc = fs.readFileSync(base + 'app.js', 'utf8');

class El {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = []; this._html = ''; this._text = '';
    this.dataset = {}; this.attrs = {}; this.listeners = {};
    this.style = { setProperty() {} };
    const set = new Set();
    this._classes = set;
    this.classList = {
      add: c => set.add(c), remove: c => set.delete(c),
      contains: c => set.has(c),
      toggle: (c, force) => { if (force === undefined) force = !set.has(c); force ? set.add(c) : set.delete(c); return force; }
    };
  }
  set className(v) { this._classes.clear(); String(v).split(/\s+/).filter(Boolean).forEach(c => this._classes.add(c)); }
  get className() { return [...this._classes].join(' '); }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get innerHTML() { return this._html + this.children.map(c => c.innerHTML || '').join(''); }
  set textContent(v) { this._text = String(v); }
  get textContent() {
    return (this._text + ' ' + this._html.replace(/<[^>]*>/g, ' ') + ' ' +
      this.children.map(c => c.textContent).join(' ')).replace(/\s+/g, ' ');
  }
  appendChild(c) { if (c && c.isFragment) { c.children.slice().forEach(x => this.children.push(x)); } else if (c) this.children.push(c); return c; }
  insertAdjacentHTML(pos, html) { this._html += html; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  click() { (this.listeners.click || []).forEach(fn => fn({ stopPropagation() {} })); }
  focus() {} scrollIntoView() { this.scrolled = true; }
  remove() { this.removed = true; }
  getContext() {
    if (!this._ctx) {
      const texts = [];
      this._ctx = {
        texts, font: '', fillStyle: '', strokeStyle: '', lineWidth: 1,
        textAlign: '', textBaseline: '', direction: '',
        shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
        measureText: t => ({ width: String(t).length * 26 }),
        createLinearGradient: () => ({ addColorStop() {} }),
        drawImage() {}, fillRect() {}, beginPath() {}, moveTo() {},
        lineTo() {}, stroke() {}, closePath() {}, fill() {},
        fillText(t, x, y) { texts.push({ t: String(t), x, y, font: this.font, fill: this.fillStyle }); }
      };
    }
    return this._ctx;
  }
  toDataURL() { return 'data:image/png;base64,QUJD'; }
  getBoundingClientRect() { return { top: 9999 }; }
  _walk(out) { this.children.forEach(c => { out.push(c); c._walk && c._walk(out); }); return out; }
  querySelectorAll(sel) {
    const all = this._walk([]);
    if (sel.startsWith('.')) {
      const parts = sel.slice(1).split('.');
      return all.filter(e => parts.every(p => e._classes && e._classes.has(p)));
    }
    return all.filter(e => e.tagName === sel.toUpperCase());
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function run(search, seedStorage, bridge) {
  const main = new El('main');
  const tabBtns = ['library', 'map', 'prosody', 'search'].map(t => {
    const b = new El('button'); b.dataset.tab = t; return b;
  });
  const storage = Object.assign({}, seedStorage || {});
  const sandbox = {
    console, URLSearchParams, setTimeout, requestAnimationFrame: fn => fn(),
    localStorage: {
      getItem: k => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); }
    },
    navigator: {},
    Android: bridge,
    Image: class { set src(v) { this._src = v; if (this.onload) this.onload(); } get src() { return this._src; } },
    Audio: class {
      constructor() { this.listeners = {}; this.paused = true; sandbox.__audios.push(this); }
      addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
      play() { this.paused = false; return Promise.resolve(); }
      pause() { this.paused = true; }
      fire(t) { (this.listeners[t] || []).forEach(fn => fn()); }
    },
    location: { search, protocol: 'file:' },
    history: { pushState() {}, replaceState() {}, back() {} },
  };
  const docBody = new El('body');
  sandbox.document = {
    title: '',
    documentElement: new El('html'),
    body: docBody,
    _body: docBody,
    createElement: t => new El(t),
    createDocumentFragment: () => { const f = new El('fragment'); f.isFragment = true; return f; },
    fonts: { load: () => Promise.resolve([]), ready: Promise.resolve() },
    querySelector: sel => sel === '#main' ? main : (docBody.querySelector(sel) || new El('meta')),
    querySelectorAll: sel => sel === '#tabbar button' ? tabBtns : []
  };
  sandbox.__audios = [];
  sandbox.window = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.removeEventListener = () => {};
  sandbox.scrollTo = () => {};
  vm.createContext(sandbox);
  vm.runInContext(dataSrc, sandbox);
  vm.runInContext(prosSrc, sandbox);
  vm.runInContext(placesSrc, sandbox);
  vm.runInContext(appSrc, sandbox);
  return { main, storage, sandbox, tabBtns, body: docBody };
}

let pass = 0, fail = 0;
const ok = (cond, label) => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL') + ' ' + label); };
const has = (r, txt) => r.main.textContent.includes(txt) || r.main.innerHTML.includes(txt);

let r = run('');
ok(has(r, 'أطلال') && has(r, 'بيت اليوم') && has(r, 'المكتبة'), 'library: header + verse of day + library');
ok(has(r, 'امرؤ القيس') && has(r, 'طرفة') && has(r, 'زهير') && has(r, 'لبيد') && has(r, 'عمرو بن كلثوم') && has(r, 'الحارث') && has(r, 'عنترة بن شداد العبسي'), 'library: 7 poet cards');
ok(has(r, 'المعلّقات السبع بشرح الزوزني') && !has(r, 'قريبًا'), 'library: subtitle المعلّقات السبع, no coming-soon line');
ok(r.main.querySelectorAll('.poet').length === 7, 'library: exactly 7 poet cards');
ok(!has(r, 'كمّل من حيث وقفت'), 'library: no resume strip without last position');

r = run('', { 'atlal:last': JSON.stringify({ poem: 0, index: 23 }),
              'muallaqat:memorized:imru': JSON.stringify({ 1: true, 2: true }) });
ok(has(r, 'كمّل من حيث وقفت'), 'library: resume strip from stored last position');

r = run('?view=poet&poem=imru');
ok(has(r, 'الملك الضِّلِّيل') && has(r, 'أغراض القصيدة') && has(r, 'فهرس الأبيات') && has(r, 'ابدأ القراءة'), 'poet page imru');
r = run('?view=poet&poem=labid');
ok(has(r, 'الكامل') && has(r, 'عفت الديار'), 'poet page labid');
const labidSteps = r.main.querySelectorAll('.journey-step');
ok(labidSteps.length === 5 &&
   labidSteps.map(s => s.textContent.trim()).join('|') ===
     'عفت الديار|وصف الناقة|الفخر بالقوم|الكرم والضيافة|الحكمة والفناء',
   'labid themes: one vertical row per theme, labels intact and in order');
ok(has(r, 'لا شيء بعد') && has(r, 'لم تبدأ بعد') && !r.main.innerHTML.includes('<b>٠</b>'),
   'stats zero state: readable words, no dot-like ٠ numeral');
const expectedThemes = {
  imru: ['الوقوف على الأطلال', 'وصف الحبيبة', 'الليل والهم', 'وصف الفرس', 'المطر والسيل'],
  tarafa: ['أطلال خولة', 'وصف الناقة', 'الفخر والكرم', 'الخمر والمجلس', 'الحكمة والموت'],
  zuhair: ['أطلال أم أوفى', 'مدح أهل الصلح', 'ذمّ الحرب', 'الحكمة', 'أخلاق الرجال'],
  labid: ['عفت الديار', 'وصف الناقة', 'الفخر بالقوم', 'الكرم والضيافة', 'الحكمة والفناء'],
  amr: ['الخمر والنديم', 'الفخر بتغلب', 'التهديد والوعيد', 'أيام العرب', 'السيادة والكرم'],
  harith: ['بين أسماء', 'الخصومة والاعتذار', 'مفاخر بكر', 'أيام العرب', 'الحكمة والختام'],
  antara: ['هل غادر الشعراء', 'دار عبلة بالجواء', 'وصف الناقة', 'الخمر والكرم', 'الفروسية والفرس']
};
Object.keys(expectedThemes).forEach(id => {
  const rr = run('?view=poet&poem=' + id);
  const labels = rr.main.querySelectorAll('.journey-step')
    .map(s => s.textContent.trim());
  ok(labels.join('|') === expectedThemes[id].join('|'),
     'themes rows intact for ' + id + ' (' + labels.length + ' rows)');
});
r = run('?view=poet&poem=labid', {
  'atlal:favorites': JSON.stringify(['labid:1', 'labid:2']),
  'atlal:last': JSON.stringify({ poem: 3, index: 4 })
});
ok(has(r, '٨٨') && has(r, '٢') && has(r, '٥') && !has(r, 'لا شيء بعد') && !has(r, 'لم تبدأ بعد'),
   'stats nonzero state: Arabic-Indic numerals for favorites + last verse');

r = run('?view=reader&poem=imru&v=1');
const rows = r.main.querySelectorAll('.vrow');
ok(rows.length === 81, 'poem page renders all 81 verses consecutively (' + rows.length + ')');
ok(r.main.querySelectorAll('.hemi').length === 162 &&
   r.main.querySelectorAll('.sadr').length === 81 &&
   r.main.querySelectorAll('.ajuz').length === 81,
   'every verse row has صدر + عجز opposite cells (162 hemistichs)');
ok(rows.every(row => row.querySelectorAll('.hemi').length === 2), 'each row: exactly two hemistich cells');
ok(has(r, 'قِفَا نَبْكِ') && has(r, 'بِسِقْطِ اللِّوَى'), 'first verse both hemistichs present');
ok(!has(r, 'بيت بيت') && !has(r, 'قراءة متصلة') && !has(r, 'مخطوطة'), 'no reader mode segmented control');
ok(!has(r, 'الشرح'), 'layers lazy: no sharh before tap');
r.main.querySelectorAll('.vcols')[0].click();
ok(has(r, 'الشرح') && has(r, 'المصدر') && has(r, 'خاطب صاحبيه'),
   'tap verse expands sharh card in place');
ok(!has(r, 'التقطيع العروضي') && r.main.querySelectorAll('.layer-sharh').length === 1,
   'no scansion layer in verse expansion; sharh card tagged');
r.main.querySelectorAll('.vcols')[0].click();
ok(r.main.querySelectorAll('.vrow').every(x => !x.classList.contains('open')), 'tap again collapses');
const idxBtns = r.main.querySelectorAll('.numbtn');
ok(idxBtns.length === 81, 'reader verse index has 81 jump buttons');
idxBtns[10].click();
ok(JSON.parse(r.storage['atlal:last']).index === 10, 'index jump sets last-read verse 11');
ok(r.main.querySelectorAll('.vrow')[10].scrolled === true, 'index jump scrolls to the verse');
r = run('?view=reader&poem=tarafa&v=21');
r.main.querySelectorAll('.vcols')[20].click();
ok(has(r, 'مُستدرك') || has(r, 'التبريزي'), 'expanded borrowed verse provenance (tarafa 21)');
r = run('?view=reader&poem=labid&v=1');
ok(r.main.querySelectorAll('.vrow').length === 88 && has(r, 'عَفَتِ الدِّيَار'), 'labid poem page: 88 consecutive verses');
r = run('?view=reader&poem=imru&v=1&theme=night');
ok(r.sandbox.document.documentElement.dataset.theme === 'night', 'night theme applied');

r = run('');
ok(!has(r, 'الحفظ') && !has(r, 'حفظ'), 'library: no memorization text/rings anywhere');
r = run('?view=poet&poem=imru');
ok(!has(r, 'ابدأ الحفظ') && !has(r, 'حفظته'), 'poet page: no memorize button/summary');
r = run('?view=memorize&poem=imru');
ok(has(r, 'بيت اليوم') && !has(r, 'اكشف'), 'old memorize deep link falls back to library');
r = run('', { 'muallaqat:memorized:imru': JSON.stringify({ 1: true }) });
ok(r.storage['muallaqat:memorized:imru'] === JSON.stringify({ 1: true }),
   'stored memorization data left untouched (not read, not wiped)');
r = run('?view=reader&poem=amr&v=1');
ok(r.main.querySelectorAll('.vrow').length === 103 && has(r, 'هُبّي'), 'amr poem page: 103 consecutive verses');
r.main.querySelectorAll('.vcols')[69].click();
ok(has(r, 'لا شرح لهذا البيت'), 'amr verse 70: declared no-sharh layer');
r = run('?view=reader&poem=harith&v=1');
ok(r.main.querySelectorAll('.vrow').length === 82 && has(r, 'أَسماءُ'), 'harith poem page: 82 consecutive verses');
r = run('?view=poet&poem=amr');
ok(has(r, 'الوافر') && has(r, 'سيد تغلب'), 'poet page amr');
r = run('?view=poet&poem=harith');
ok(has(r, 'الخفيف') && has(r, 'خطيب بكر'), 'poet page harith');
r = run('?view=poet&poem=antara');
ok(has(r, 'الكامل') && has(r, 'فارس عبس') && has(r, '٧٥'), 'poet page antara: الكامل + epithet + ٧٥ بيتًا');
r = run('?view=reader&poem=antara&v=1');
ok(r.main.querySelectorAll('.vrow').length === 75 && has(r, 'هَلْ غَادَرَ'), 'antara poem page: 75 consecutive verses');
ok(r.main.querySelectorAll('.hemi').length === 150, 'antara: صدر قصاد عجز for every verse (150 hemistichs)');
r.main.querySelectorAll('.vcols')[74].click();
ok(has(r, 'إِنْ يَفْعَلَا') && has(r, 'الشرح') && has(r, 'ص265'), 'antara last verse expands with sharh + provenance ص265');
r = run('?view=reader&poem=antara&v=2');
r.main.querySelectorAll('.vcols')[1].click();
ok(r.main.querySelectorAll('.layer-sharh').length === 1 &&
   r.main.querySelectorAll('.layer-gloss').length === 1 &&
   has(r, 'غريب الألفاظ') && has(r, 'الجواء') && !has(r, 'التقطيع العروضي'),
   'antara verse 2: sharh + ghareeb cards, no scansion card');
r = run('?view=search&q=' + encodeURIComponent('هل غادر الشعراء'));
ok(has(r, 'نتيجة') && has(r, 'عنترة'), 'search finds antara opening verse');
r = run('?view=search&q=' + encodeURIComponent('الأندرينا'));
ok(has(r, 'نتيجة') && has(r, 'عمرو'), 'search finds verse in new poem (amr)');
r = run('?view=prosody&demo=1');
ok(has(r, 'العروض') && has(r, 'الطويل'), 'prosody analyser demo -> الطويل');
r = run('?view=search&q=' + encodeURIComponent('قفا نبك'));
ok(has(r, 'نتيجة') && has(r, 'قِفَا'), 'search unvocalized finds verse');
r = run('?view=favorites', { 'atlal:favorites': JSON.stringify(['imru:1']) });
ok(has(r, 'المفضلة') && has(r, 'قِفَا'), 'favorites list');
r = run('?view=favorites');
ok(has(r, 'لا أبيات مفضلة'), 'favorites empty state');

/* places map */
r = run('?view=map');
const PLACES = r.sandbox.window.PLACES;
ok(has(r, 'خريطة الأماكن') && has(r, 'مواضع تقريبية على خريطة مرسومة للتقريب، لا خريطة جغرافية دقيقة'),
   'map: title + visible schematic disclaimer');
ok(r.main.querySelectorAll('.pin').length === PLACES.length,
   'map: one pin per place (' + r.main.querySelectorAll('.pin').length + '/' + PLACES.length + ')');
ok(r.main.querySelectorAll('.place-row').length === PLACES.length, 'map: list rows = places');
ok(has(r, 'سقط اللوى') && has(r, 'برقة ثهمد') && has(r, 'الأندرين') && has(r, 'تبالة'),
   'map: major place labels visible');
const mapChips = r.main.querySelectorAll('.pchip');
ok(mapChips.length === 8, 'map: filter chips الكل + 7 poets (' + mapChips.length + ')');
mapChips[5].click(); /* عمرو بن كلثوم */
const dimmed = r.main.querySelectorAll('.pin').filter(p => p.classList.contains('dim')).length;
const amrPlaces = PLACES.filter(p => p.poem === 'amr').length;
ok(dimmed === PLACES.length - amrPlaces, 'map filter amr: other pins dimmed (' + dimmed + ')');
ok(r.main.querySelectorAll('.place-row').length === amrPlaces, 'map filter amr: list narrowed to ' + amrPlaces);
r = run('?view=map');
r.main.querySelectorAll('.pin')[0].click(); /* سقط اللوى */
ok(has(r, 'سقط اللوى') && has(r, 'قِفَا نَبْكِ') && has(r, 'افتح البيت في القصيدة'),
   'map pin tap: card shows place + verse + open button');
r.main.querySelectorAll('.place-open')[0].click();
ok(r.main.querySelectorAll('.vrow').length === 81 && has(r, 'معلقة امرئ القيس'),
   'map card open: reader at imru poem');
ok(JSON.parse(r.storage['atlal:last']).index === 0, 'map jump records last-read verse');
r = run('?view=map&theme=night');
ok(r.sandbox.document.documentElement.dataset.theme === 'night' &&
   r.main.querySelectorAll('.pin').length === PLACES.length, 'map renders in night theme');

/* verse card (v3.1) */
r = run('');
ok(r.main.querySelectorAll('.hero-card').length === 1, 'library: verse-of-day card button present');
const bridgeCalls = [];
const fakeBridge = {
  shareText() {}, setChrome() {},
  shareImage(b64, name) { bridgeCalls.push(['share', b64, name]); },
  saveImage(b64, name) { bridgeCalls.push(['save', b64, name]); return 'ok'; }
};
r = run('?view=reader&poem=antara&v=1', null, fakeBridge);
r.main.querySelectorAll('.vcols')[0].click();
const actionBtns = r.main.querySelectorAll('.verse-actions')[0].children;
ok(actionBtns.length === 4 && actionBtns[0].textContent.includes('استمع') &&
   actionBtns[3].textContent.includes('بطاقة'),
   'reader: استمع + مفضلة/مشاركة/بطاقة actions');
ok(r.main.querySelectorAll('.playall-btn').length === 1, 'reader: تشغيل القصيدة button present');
/* audio: single verse play/pause + play-all sequencing */
actionBtns[0].click();
const A = r.sandbox.window.__atlal;
ok(A.player.playing && A.player.poemId === 'antara' && A.player.index === 0 &&
   r.sandbox.__audios[0].src === 'audio/antara/001.mp3',
   'audio: استمع plays antara verse 1 file');
actionBtns[0].click();
ok(!A.player.playing && r.sandbox.__audios[0].paused, 'audio: استمع again pauses');
r.main.querySelectorAll('.playall-btn')[0].click();
ok(A.player.mode === 'all' && A.player.playing && A.player.index === 0,
   'audio: تشغيل القصيدة starts sequential mode');
r.sandbox.__audios[0].fire('ended');
ok(A.player.index === 1 && r.sandbox.__audios[0].src === 'audio/antara/002.mp3' &&
   r.main.querySelectorAll('.vrow')[1].classList.contains('playing'),
   'audio: play-all advances + highlights next verse');
r.main.querySelectorAll('.playall-btn')[0].click();
ok(!A.player.playing, 'audio: play-all button stops playback');
actionBtns[3].click();
const modal = r.body.querySelector('.card-modal');
ok(!!modal, 'card: preview sheet opens');
setTimeout(() => {
  const preview = r.body.querySelector('.card-preview');
  ok(preview && !preview.classList.contains('hidden') &&
     String(preview.src).startsWith('data:image/png'),
     'card: preview image generated from canvas');
  const texts = [];
  const ctx = {
    font: '', fillStyle: '', measureText: t => ({ width: String(t).length * 26 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    drawImage() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    stroke() {}, closePath() {}, fill() {},
    fillText(t) { texts.push(String(t)); }
  };
  const antara = r.sandbox.window.POEMS[6];
  r.sandbox.window.__atlal.drawCard(ctx, {}, antara.verses[0].sadr, antara.verses[0].ajuz, antara.meta.poet);
  ok(texts.join('|') === ['أطلال', antara.verses[0].sadr, antara.verses[0].ajuz, 'عنترة بن شداد العبسي'].join('|'),
     'card draw: only أطلال + صدر + عجز + poet name, verse text exact');
  ok(!texts.some(t => t.includes('الزوزني') || t.includes('٥٩٤') || t.includes('الكامل')),
     'card draw: no subtitle / verse count / metre line');
  const btns = r.body.querySelectorAll('.card-btns')[0].children;
  ok(btns.length === 3 && !btns[0].disabled && !btns[1].disabled,
     'card: مشاركة + حفظ + إغلاق enabled after generation');
  btns[0].click();
  ok(bridgeCalls.length === 1 && bridgeCalls[0][0] === 'share' &&
     bridgeCalls[0][1] === 'QUJD' && bridgeCalls[0][2] === 'atlal-antara-1.png',
     'card share: PNG base64 + filename to Android bridge');
  btns[1].click();
  ok(bridgeCalls.length === 2 && bridgeCalls[1][0] === 'save' &&
     r.body.querySelector('.card-status').textContent.includes('اتحفظت'),
     'card save: bridge save + success status');
  btns[2].click();
  ok(modal.removed === true, 'card: إغلاق removes the sheet');
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
}, 40);
