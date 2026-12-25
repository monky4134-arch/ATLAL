#!/usr/bin/env node
/*
 * build_harith.js — معلقة الحارث بن حلزة اليشكري (الخفيف، قافية الهمزة)
 *
 * المصدر المثبّت: شرح المعلقات السبع للزوزني، نسخة المكتبة الشاملة
 * (shamela.ws/book/11253). القصيدة آخر قصائد الكتاب: تبدأ ص269
 * (رابط الشاملة /290) وتنتهي بالبيت ٨٢ في ص286 (رابط /307).
 * رقم رابط الشاملة = رقم الصفحة المطبوعة + 21 في هذا النطاق.
 *
 * المدخل: raw/harith/page-<printedPage>.txt — نص كل صفحة كما جُلب من
 * الشاملة حرفيًا (سطر العنوان وسطر URL في الأعلى منّا للتوثيق، وبعدهما
 * نص الصفحة). الحواشي في ذيل الصفحة بعد سطر «---» محفوظة في الخام
 * لكنها لا تدخل الشرح.
 *
 * المنهج (نفس منهج القصائد الأربع الموجودة):
 *  - حروف البيت وحركاته كما تطبعها الشاملة تمامًا؛ لا حركة مضافة من
 *    طبعة أخرى، ولا تطبيع إملائي. الاستثناء الوحيد الموروث من خط
 *    الإنتاج الأصلي: حذف التطويل (U+0640) والحروف صفرية العرض،
 *    وهي علامات تقسيم سطر لا حروف (انظر clean() في build_data.js).
 *  - أرقام الحواشي (١، ٢) الملتصقة بآخر الكلمات تُحذف من النص المعروض.
 *  - الشرح: نص الزوزني نفسه. الفقرة اللغوية المنفصلة بفقرة مستقلة
 *    تذهب إلى ghareeb، وفقرة «يقول:» إلى sharh. إذا اختلط اللغوي
 *    والمعنى في فقرة واحدة بقيت الفقرة كلها في sharh (نمط لبيد)،
 *    ويُستخرج المعجم من جزئها اللغوي إن انفصل نظيفًا.
 *  - gloss: أزواج [لفظ، معنى] مستخرجة آليًا من نصه اللغوي بصيغة
 *    «اللفظ: المعنى.» فقط، مع إضافات/حذوفات موثقة في GLOSS_FIXES
 *    أدناه — كلها من كلماته حرفيًا. لا معنى مخترع.
 *  - scan: 'exact' فقط إذا أعاد Prosody.analyze نتيجة exact
 *    بحرها «الخفيف»؛ غير ذلك 'unresolved'. لا تخمين.
 *  - variants (فروق التبريزي): محذوفة — لم تُجلب صفحات التبريزي لهذه
 *    القصيدة تحققًا مباشرًا، فلا فروق مدّعاة. انظر harith-report.md.
 *
 * التشغيل: node build_harith.js  →  يكتب harith.json بجانبه.
 */
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const RAW = path.join(HERE, 'raw', 'harith');
const Prosody = require(path.join(HERE, '..', '..', 'web', 'js', 'prosody.js'));

const AR = '٠١٢٣٤٥٦٧٨٩';
const a2i = s => parseInt(s.split('').map(c => AR.indexOf(c)).join(''), 10);

// حذف التطويل والحروف صفرية العرض فقط (كما في خط الإنتاج الأصلي)
const clean = s => s.replace(/[​-‏ـ]/g, '').replace(/\s+/g, ' ').trim();

// حذف أرقام الحواشي الملتصقة بآخر كلمة (١/٢/٣ بعد حرف عربي أو حركة)،
// مع إبقاء أرقام الإحالات داخل [ ] مثل [غافر: ٣٦، ٣٧].
function stripFootnoteMarkers(s) {
  return s.replace(/(?<=[ء-يً-ٰٟ])[١٢٣](?=[\s،.؛:؟!]|$)/g, '');
}

/* ---------- قراءة الصفحات الخام وتقطيعها إلى أبيات وفقرات ---------- */
function readPages() {
  return fs.readdirSync(RAW)
    .filter(f => /^page-\d+\.txt$/.test(f))
    .map(f => ({ page: parseInt(f.match(/\d+/)[0], 10), file: f }))
    .sort((a, b) => a.page - b.page)
    .map(({ page, file }) => {
      let t = fs.readFileSync(path.join(RAW, file), 'utf8');
      const lines = t.split('\n');
      // إسقاط سطري التوثيق (العنوان + URL) وكل ما بعد فاصل الحواشي ---
      const body = [];
      for (const l of lines.slice(2)) {
        if (l.trim() === '---') break;
        body.push(l);
      }
      return { page, text: body.join('\n') };
    });
}

function parseVerses(pages) {
  const verses = [];
  let cur = null;
  for (const { page, text } of pages) {
    // فقرات مفصولة بسطر فارغ
    const paras = text.split(/\n\s*\n/).map(p => clean(p)).filter(Boolean);
    for (const p of paras) {
      const m = p.match(/^([٠-٩]+)\s*-\s*$/);
      if (m) {
        cur = { n: a2i(m[1]), page, verseLine: null, paras: [] };
        verses.push(cur);
        continue;
      }
      if (!cur) continue; // عنوان القصيدة في ص269
      if (!cur.verseLine && p.includes(' ... ')) { cur.verseLine = p; continue; }
      cur.paras.push(p);
    }
  }
  return verses;
}

/* ---------- فصل الغريب عن الشرح ---------- */
// فقرة لغوية = فيها صيغة «لفظ: معنى» وليست بادئة بـ«يقول»
const isGlossaryPara = p => !p.startsWith('يقول') && /[^:]{2,40}:/.test(p);

function splitSharh(paras) {
  if (!paras.length) return { sharh: '', ghareeb: null, glossSource: '' };
  const yi = paras.findIndex(p => p.startsWith('يقول'));
  if (yi === -1) {
    // لا فقرة «يقول»: إن كانت الأولى لغوية والباقي معنى (كبيت ١٨:
    // لغوي ثم «كان تحرير المعنى») فالأولى غريب والباقي شرح،
    // وإلا فالكل شرح.
    if (paras.length > 1 && isGlossaryPara(paras[0])) {
      return { ghareeb: paras[0], sharh: paras.slice(1).join(' '), glossSource: paras[0] };
    }
    const whole = paras.join(' ');
    return { sharh: whole, ghareeb: null, glossSource: preYaqul(whole) };
  }
  const before = paras.slice(0, yi);
  const after = paras.slice(yi);
  if (before.length && before.every(isGlossaryPara)) {
    return { ghareeb: before.join(' '), sharh: after.join(' '), glossSource: before.join(' ') };
  }
  // فقرة/فقرات قبل «يقول» ليست لغوية (كبيت ٤: «هذه كلها مواضع…»)
  // أو فقرة واحدة مختلطة: الكل شرح، والمعجم من الجزء قبل «يقول:»
  const whole = paras.join(' ');
  return { sharh: whole, ghareeb: null, glossSource: preYaqul(whole) };
}

// الجزء اللغوي من فقرة مختلطة: ما قبل «يقول:» (أو «ثم فسر… فقال:»
// كما في بيت ١٦) إن وُجدت فيه صيغة معجمية
function preYaqul(text) {
  const m = text.match(/يقول:|ثم فسر/);
  if (!m || m.index <= 0) return '';
  const pre = text.slice(0, m.index).trim();
  return /:/.test(pre) ? pre : '';
}

/* ---------- استخراج المعجم ---------- */
// جمل بصيغة «اللفظ: المعنى.» من نص الزوزني اللغوي فقط.
const BAD_TERM = /^(يقول|قوله|ومنه|ثم|وهو|وهي|وهذا|وهذه|الباء|ما في|يريد|أي|إن|أن|كان|قد|لم|لا|هل|من|في|على|إلى|عند|بعد|قبل|حين|إذا|لما|كل|غير أني)/;
function extractGloss(src) {
  if (!src) return [];
  const out = [];
  // تقسيم إلى جمل على النقطة المتبوعة بمسافة أو نهاية النص
  const sentences = src.split(/\.\s+/).map(s => s.replace(/\.$/, '').trim()).filter(Boolean);
  for (const s of sentences) {
    const m = s.match(/^([^:]{2,40}):\s*(.+)$/);
    if (!m) continue;
    const term = m[1].trim();
    const meaning = m[2].trim().replace(/[،؛:]$/, '');
    if (term.split(/\s+/).length > 4) continue;
    if (BAD_TERM.test(term)) continue;
    if (/[؟!]/.test(term)) continue;
    if (meaning.length < 2) continue;
    out.push([term, meaning]);
  }
  return out;
}

/*
 * إصلاحات معجم موثقة: كل معنى هنا منقول حرفيًا من نص الزوزني في
 * شرح البيت نفسه (مواضع لا تلتقطها الصيغة الآلية «لفظ: معنى.»:
 * صيغة «أي» التفسيرية، أو لغوي جاء بعد «يقول:»، أو لفظ مركّب).
 * add: أزواج تُضاف؛ drop: ألفاظ تُلتقط آليًا وليست معجمًا فتُحذف.
 */
const GLOSS_FIXES = {
  5:  { add: [['الدَّلْه والدَّلَهُ', 'ذهاب العقل، والتدلية إزالته']] },
  6:  { add: [['ألوى بالشيء', 'أشار به']] },
  7:  { add: [['الصلاء', 'مصدر صَلْيِ النَّار، وصَلِيَ بالنار يصلى صِلَىً وَصِلَاءً إذا احترق بها أو ناله حرّها']] },
  9:  { add: [['غير أني', 'يريد ولكني']] },
  17: { add: [['الخلي', 'البريء الخالي من الذنب']] },
  22: { drop: ['الغراة'] , add: [['الغراة', 'اسم بمعنى الإغراء']] },
  25: { add: [['قوله: بنا', 'أي تردينا']] },
  29: { add: [['أدّوها', 'أي فوضوها']] },
  34: { add: [['الانتهاب', 'الإغارة']] },
  36: { add: [['أحرمنا', 'أي دخلنا في الشهر الحرام']] },
  44: { add: [['هداهم', 'أي تقدمهم']] },
  62: { add: [['الأسلاب', 'جمع السلب وهو الثياب والسلاح والفرس']] },
  64: { add: [['الفلاة', 'تجمع على الفلا ثم تجمع الفلا على الأفلاء']] },
  // لفظان في جملة واحدة بصيغتين معجميتين: الآلية تلتقط الأولى بمعنى
  // يشمل الثانية، فنفصلهما كما كتبهما
  10: { drop: ['الرأل'], add: [['الرأل', 'ولد النعامة، والجمع رئال'], ['الدوِّية', 'منسوبة إلى الدوّ وهي المفازة']] },
  35: { drop: ['السعف'], add: [['السعف', 'أغصان النخلة، والوحدة سَعَفة'], ['الحساء', 'موضع بعينه']] },
  45: { drop: ['الأشر'], add: [['الأشر', 'البطر'], ['الأشراء', 'البَطِرة']] },
  // نقطة مكان النقطتين في الأصل: «القُنّاص. جمع قانص وهو الصائد»
  11: { add: [['القُنّاص', 'جمع قانص وهو الصائد']] },
  15: { add: [['عُني الرجل بالشيء', 'يُعْنَى به فهو معني به']] },
  18: { add: [['العير', 'يفسر بالسيد، والحمار، والوتد، والقذى، وجبل بعينه']] },
  20: { add: [['التصهال', 'كالصهيل']] },
  24: { drop: ['وما في قوله'], add: [['تبييض العين', 'كناية عن الإعماء']] },
  50: { add: [['قيس', 'أراد قيس بن معد يكرب من ملوك حمير']] },
  // تقصير معانٍ يطول فيها الاستطراد (النص الكامل باقٍ في ghareeb)
  65: { drop: ['التعاشي'], add: [['التعاشي', 'التعامي']] },
  67: { drop: ['المهارق'], add: [['المهارق', 'جمع المهرق، وهو فارسي معرب']] },
  69: { drop: ['الحجرة'], add: [['الحجرة', 'الناحية، والجمع الْحَجْرات']] },
};

function applyGlossFixes(n, gloss) {
  const fix = GLOSS_FIXES[n];
  if (!fix) return gloss;
  let g = gloss;
  if (fix.drop) g = g.filter(([t]) => !fix.drop.includes(t));
  if (fix.add) for (const pair of fix.add) if (!g.some(([t]) => t === pair[0])) g.push(pair);
  return g;
}

/* ---------- البناء ---------- */
function build() {
  const pages = readPages();
  const raw = parseVerses(pages);
  const verses = raw.map(v => {
    if (!v.verseLine) throw new Error('بيت بلا نص: ' + v.n);
    const [sadrRaw, ajuzRaw] = v.verseLine.split(' ... ');
    const sadr = stripFootnoteMarkers(clean(sadrRaw));
    const ajuz = stripFootnoteMarkers(clean(ajuzRaw));
    const paras = v.paras.map(p => stripFootnoteMarkers(p));
    const { sharh, ghareeb, glossSource } = splitSharh(paras);
    const gloss = applyGlossFixes(v.n, extractGloss(glossSource));
    const r = Prosody.analyze(sadr + ' ◆ ' + ajuz);
    const scan = (r.exact || []).some(e => e.meter === 'الخفيف') ? 'exact' : 'unresolved';
    const out = { n: v.n, page: v.page, sadr, ajuz, sharh };
    if (ghareeb) out.ghareeb = ghareeb;
    out.gloss = gloss;
    out.scan = scan;
    out.prov = 'الزوزني، الشاملة، ص' + v.page;
    return out;
  });

  const exact = verses.filter(v => v.scan === 'exact').length;
  const poem = {
    id: 'harith',
    meta: {
      title: 'معلقة الحارث بن حلزة',
      poet: 'الحارث بن حلزة اليشكري',
      short: 'الحارث',
      meter: 'الخفيف',
      rhyme: 'الهمزة',
      count: verses.length,
      base: 'شرح المعلقات السبع للزوزني (ت ٤٨٦هـ) — طبعة المكتبة الشاملة، النصّ كما هو',
      baseNote: 'الحروف والحركات كلها للزوزني. لم تُضف حركة من طبعة أخرى.',
      sharhSource: 'شرح الزوزني نفسه، بصفحته في طبعة الشاملة',
      exact,
    },
    verses,
  };

  /* ---------- تحقق ---------- */
  const errs = [];
  const seen = new Set();
  for (const v of verses) {
    if (seen.has(v.n)) errs.push('رقم مكرر: ' + v.n);
    seen.add(v.n);
    for (const k of ['n', 'page', 'sadr', 'ajuz', 'prov', 'scan'])
      if (v[k] === undefined || v[k] === '') errs.push(`بيت ${v.n}: حقل ناقص ${k}`);
    if (typeof v.sharh !== 'string') errs.push(`بيت ${v.n}: sharh ليس نصًا`);
    if (!['exact', 'unresolved'].includes(v.scan)) errs.push(`بيت ${v.n}: scan غير صالح`);
    for (const g of v.gloss)
      if (!Array.isArray(g) || g.length !== 2 || g.some(x => typeof x !== 'string' || !x))
        errs.push(`بيت ${v.n}: زوج معجم فاسد ${JSON.stringify(g)}`);
  }
  for (let n = 1; n <= verses.length; n++)
    if (!seen.has(n)) errs.push('رقم ساقط من الترقيم: ' + n);
  if (poem.meta.exact !== exact) errs.push('meta.exact لا يطابق الأبيات');
  if (poem.meta.count !== verses.length) errs.push('meta.count لا يطابق الأبيات');
  if (errs.length) { console.error('أخطاء تحقق:\n' + errs.join('\n')); process.exit(1); }

  const dest = path.join(HERE, 'harith.json');
  fs.writeFileSync(dest, JSON.stringify(poem, null, 1) + '\n');
  const withGloss = verses.filter(v => v.gloss.length).length;
  const withGhareeb = verses.filter(v => v.ghareeb).length;
  const noSharh = verses.filter(v => !v.sharh).map(v => v.n);
  console.log(`harith.json: ${verses.length} بيتًا، exact=${exact}، معجم في ${withGloss} بيتًا، ghareeb في ${withGhareeb} بيتًا، بلا شرح منفصل: ${noSharh.join(',') || 'لا شيء'}`);
  console.log('الصفحات الخام:', pages.map(p => p.page).join(','));
}

build();
