/* أطلال — v3.3 app shell (v3.2 + إلقاء صوتي لكل بيت) (v3.0 + بطاقة مشاركة مصوّرة لكل بيت) (المعلّقات السبع كاملة): library / poet / poem page (صدر قصاد عجز) / map / prosody / search
   Data (js/data.js) and prosody engine (js/prosody.js) are untouched from v1.
   Map places live in js/places.js and reference verses by poem id + number. */
(function () {
  'use strict';
  const POEMS = window.POEMS || [window.POEM];
  const params = new URLSearchParams(location.search);

  /* ---------- poet presentation info (descriptive only) ---------- */
  const INFO = {
    imru: { accent: '#7d1d1d', rhyme: 'اللام', epithet: 'الملك الضِّلِّيل · كندة · القرن السادس الميلادي',
      bio: 'حُندج بن حُجر الكندي، أشهر شعراء الجاهلية وأول من وقف على الأطلال وبكى الديار. خرج يطلب ثأر أبيه ملك كندة، فطاف بالعرب والروم حتى مات غريبًا، وبقيت معلقته أول الشعر العربي.',
      themes: ['الوقوف على الأطلال', 'وصف الحبيبة', 'الليل والهم', 'وصف الفرس', 'المطر والسيل'] },
    tarafa: { accent: '#a67c2e', rhyme: 'الدال', epithet: 'الشاعر الشاب · بكر بن وائل · القرن السادس الميلادي',
      bio: 'طرفة بن العبد البكري، شاعر شاب من بكر بن وائل، نظم معلقته وهو دون العشرين وقُتل صغيرًا. قصيدته أطول المعلقات، وفيها وصف الناقة الأشهر في الشعر الجاهلي وحكمة مبكرة في الموت والحياة.',
      themes: ['أطلال خولة', 'وصف الناقة', 'الفخر والكرم', 'الخمر والمجلس', 'الحكمة والموت'] },
    zuhair: { accent: '#2f4a3a', rhyme: 'الميم', epithet: 'شاعر الحكمة · مزينة · أواخر القرن السادس الميلادي',
      bio: 'زهير بن أبي سلمى المزني، شاعر الحكمة وصاحب «الحوليات» التي كان ينقّحها حولًا كاملًا قبل إخراجها. معلقته في مدح الساعين بالصلح بين عبس وذبيان وذمّ الحرب، وهي أحكم المعلقات.',
      themes: ['أطلال أم أوفى', 'مدح أهل الصلح', 'ذمّ الحرب', 'الحكمة', 'أخلاق الرجال'] },
    labid: { accent: '#274156', rhyme: 'الميم', epithet: 'المخضرم · بنو عامر · عاش حتى أدرك الإسلام',
      bio: 'لبيد بن ربيعة العامري، من بني عامر بن صعصعة، عاش طويلًا وأدرك الإسلام فأسلم، وقيل إنه لم يقل شعرًا بعده إلا قليلًا. معلقته على بحر الكامل، مطلعها «عفت الديار» من أشهر مطالع الوقوف على الأطلال.',
      themes: ['عفت الديار', 'وصف الناقة', 'الفخر بالقوم', 'الكرم والضيافة', 'الحكمة والفناء'] },
    amr: { accent: '#14555a', rhyme: 'النون', epithet: 'سيد تغلب · قاتل عمرو بن هند · القرن السادس الميلادي',
      bio: 'عمرو بن كلثوم التغلبي، سيد بني تغلب وخطيبهم، قتل الملك عمرو بن هند حين أراد إذلال أمه ليلى. معلقته خطبة فخر وتهديد على بحر الوافر، تُروى كأنها بيان تغلب كله في قصيدة واحدة.',
      themes: ['الخمر والنديم', 'الفخر بتغلب', 'التهديد والوعيد', 'أيام العرب', 'السيادة والكرم'] },
    harith: { accent: '#9a4a1f', rhyme: 'الهمزة', epithet: 'خطيب بكر · يشكر · القرن السادس الميلادي',
      bio: 'الحارث بن حلزة اليشكري، خطيب بكر وشاعرها، أنشد معلقته أمام الملك عمرو بن هند دفاعًا عن قومه في خصومتهم مع تغلب، فأعجب الملك بها وقرّبه. قصيدته على بحر الخفيف، حجاج وفخر في آن.',
      themes: ['بين أسماء', 'الخصومة والاعتذار', 'مفاخر بكر', 'أيام العرب', 'الحكمة والختام'] },
    antara: { accent: '#5e2750', rhyme: 'الميم', epithet: 'فارس عبس · صاحب عبلة · القرن السادس الميلادي',
      bio: 'عنترة بن شداد العبسي، فارس بني عبس وشاعرهم، جمع في معلقته بين حب عبلة والفروسية حتى صارت قصيدته على بحر الكامل أشهر قصائد الشجاعة والعفة في الجاهلية، مطلعها «هل غادر الشعراء من متردم».',
      themes: ['هل غادر الشعراء', 'دار عبلة بالجواء', 'وصف الناقة', 'الخمر والكرم', 'الفروسية والفرس'] }
  };
  const info = p => INFO[p.id] || { accent: '#a67c2e', rhyme: p.meta.rhyme || '', epithet: '', bio: '', themes: [] };
  const rhymeOf = p => p.meta.rhyme || info(p).rhyme;

  /* ---------- tiny helpers ---------- */
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const esc = s => (s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const AR = '٠١٢٣٤٥٦٧٨٩';
  const arNum = n => String(n).replace(/\d/g, d => AR[d]);
  const icon = (id, size) => '<svg width="' + (size || 20) + '" height="' + (size || 20) + '"><use href="#' + id + '"/></svg>';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* Declared orthographic corrections (v1 logic, preserved exactly):
     the base edition's string stays in the data, the corrected form renders,
     and every correction is disclosed under the verse. */
  const nfc = s => (s || '').normalize('NFC');
  const spellMap = v => { const m = {}; (v.spell || []).forEach(x => m[nfc(x.from)] = x.to); return m; };
  const applySpell = (text, m) => !text ? text : text.split(/\s+/).map(w => m[nfc(w)] || w).join(' ');
  const verseHalves = v => { const sm = spellMap(v); return [applySpell(v.sadr, sm), applySpell(v.ajuz, sm)]; };

  /* display-only diacritics stripping: letters are never touched */
  const stripHarakat = s => (s || '').replace(/[\u064B-\u0652\u0670]/g, '');
  /* search normalisation (v1) */
  const strip = s => (s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const footName = d => { for (const k in Prosody.FEET) if (Prosody.FEET[k] === d) return k; return '—'; };

  /* ---------- state ---------- */
  const state = {
    tab: 'library',          // library | map | prosody | search
    screen: 'library',       // library | poet | reader | favorites | map | prosody | search
    mapFilter: 'all',        // poet id filter on the places map
    mapSel: -1,              // selected place index in window.PLACES
    poem: 0, index: 0,
    theme: store.get('atlal:theme', 'parchment'),
    vscale: store.get('atlal:vscale', 1),
    diacritics: store.get('atlal:diacritics', true),
    expanded: -1,            // verse row expanded in the poem page
    jump: false              // scroll to + highlight state.index on reader render
  };
  const P = () => POEMS[state.poem];

  /* favorites */
  const favKey = (poem, v) => poem.id + ':' + v.n;
  const getFavs = () => store.get('atlal:favorites', []);
  const isFav = (poem, v) => getFavs().indexOf(favKey(poem, v)) >= 0;
  function toggleFav(poem, v) {
    const f = getFavs(), k = favKey(poem, v), i = f.indexOf(k);
    if (i >= 0) f.splice(i, 1); else f.push(k);
    store.set('atlal:favorites', f);
    return i < 0;
  }

  function applySettings() {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.style.setProperty('--vscale', state.vscale);
    const mc = document.querySelector('meta[name=theme-color]');
    if (mc) mc.setAttribute('content', state.theme === 'night' ? '#0a0e1c' : '#ebe0c6');
    document.title = 'أطلال — المعلّقات السبع بشرح الزوزني';
    if (window.Android && Android.setChrome) { try { Android.setChrome(state.theme === 'night'); } catch (e) {} }
  }
  function setTheme(t) { state.theme = t; store.set('atlal:theme', t); applySettings(); render(); }

  /* ---------- navigation with in-app back stack ---------- */
  let stack = [];
  const snap = () => ({ tab: state.tab, screen: state.screen, poem: state.poem, index: state.index });
  function navigate(mut, push) {
    mut();
    if (push !== false) {
      stack.push(snap());
      try { history.pushState({ d: stack.length }, ''); } catch (e) {}
    }
    render();
    window.scrollTo(0, 0);
  }
  function goBack() {
    if (stack.length > 1) { try { history.back(); return; } catch (e) {} }
    if (state.screen !== 'library' || state.tab !== 'library') {
      stack = [{ tab: 'library', screen: 'library', poem: state.poem, index: state.index }];
      state.tab = 'library'; state.screen = 'library'; render(); window.scrollTo(0, 0);
    }
  }
  window.addEventListener('popstate', () => {
    if (stack.length > 1) {
      stack.pop();
      const s = stack[stack.length - 1];
      state.tab = s.tab; state.screen = s.screen; state.poem = s.poem; state.index = s.index;
      render(); window.scrollTo(0, 0);
    }
  });
  const openPoet = i => navigate(() => { state.poem = i; state.tab = 'library'; state.screen = 'poet'; });
  const openReader = (poemI, verseI) => navigate(() => {
    state.poem = poemI; state.index = Math.max(0, Math.min(POEMS[poemI].verses.length - 1, verseI));
    state.screen = 'reader'; state.expanded = -1; state.jump = true; saveLast();
  });
  const saveLast = () => store.set('atlal:last', { poem: state.poem, index: state.index });

  function threadsRow(heights) {
    const t = el('div', 'threads'); t.setAttribute('aria-hidden', 'true');
    heights.forEach(h => { const i = el('i'); i.style.height = h + 'px'; t.appendChild(i); });
    return t;
  }
  const dunesSVG = (accent) =>
    '<svg class="dunes" viewBox="0 0 390 46" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="M0 34 C70 14 130 40 200 26 C270 12 330 34 390 20 L390 46 L0 46 Z" fill="' + accent + '" opacity=".16"/>' +
    '<path d="M0 40 C80 24 150 44 225 34 C300 24 345 40 390 32 L390 46 L0 46 Z" fill="var(--gold)" opacity=".30"/>' +
    '<g stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round" opacity=".5">' +
    '<path d="M52 34v-13M47 21h10"/><path d="M72 36v-8M68 28h8"/><path d="M322 30v-11M317 19h10"/></g></svg>';
  const disp = txt => state.diacritics ? txt : stripHarakat(txt);
  /* verse of the day: deterministic by local date over all verses */
  function verseOfDay(now) {
    const d = now || new Date();
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    const total = POEMS.reduce((a, p) => a + p.verses.length, 0);
    let k = ((day % total) + total) % total;
    for (let i = 0; i < POEMS.length; i++) {
      if (k < POEMS[i].verses.length) return { poem: i, index: k };
      k -= POEMS[i].verses.length;
    }
    return { poem: 0, index: 0 };
  }

  /* ================= المكتبة ================= */
  function renderLibrary(main) {
    main.appendChild(threadsRow([22, 34, 18, 40, 26, 36, 20]));
    const head = el('header', 'app-head');
    head.innerHTML =
      '<svg width="54" height="54" style="color:var(--ink)"><use href="#mark"/></svg>' +
      '<div><div class="wordmark">أطلال<span class="dot">.</span></div>' +
      '<div class="head-sub">المعلّقات السبع بشرح الزوزني</div></div>';
    const actions = el('div', 'head-actions');
    const favBtn = el('button', 'icon-btn', icon('i-heart', 22));
    favBtn.title = 'المفضلة';
    favBtn.addEventListener('click', () => navigate(() => { state.screen = 'favorites'; }));
    const themeBtn = el('button', 'icon-btn', icon(state.theme === 'night' ? 'i-sun' : 'i-moon', 22));
    themeBtn.title = state.theme === 'night' ? 'رقّ ومداد' : 'ليل البادية';
    themeBtn.addEventListener('click', () => setTheme(state.theme === 'night' ? 'parchment' : 'night'));
    actions.appendChild(favBtn); actions.appendChild(themeBtn);
    head.appendChild(actions);
    main.appendChild(head);
    const weave = el('div', 'weave'); weave.style.marginBottom = '15px';
    main.appendChild(weave);

    /* بيت اليوم */
    const vod = verseOfDay();
    const vp = POEMS[vod.poem], vv = vp.verses[vod.index];
    const hero = el('div', 'card hero');
    const heroMain = el('button', 'hero-main');
    heroMain.innerHTML = '<span class="tag">✦ بيت اليوم</span>' +
      '<p class="verse-txt">' + esc(disp(verseHalves(vv)[0])) + ' <span class="sep">◆</span> ' + esc(disp(verseHalves(vv)[1])) + '</p>' +
      '<p class="who">— ' + esc(vp.meta.poet) + ' · البيت ' + arNum(vv.n) + '</p>' + dunesSVG(info(vp).accent);
    heroMain.addEventListener('click', () => openReader(vod.poem, vod.index));
    const heroCard = el('button', 'icon-btn hero-card', icon('i-card', 20));
    heroCard.title = 'بطاقة البيت';
    heroCard.setAttribute('aria-label', 'بطاقة بيت اليوم');
    heroCard.addEventListener('click', () => openCard(vp, vv));
    hero.appendChild(heroMain); hero.appendChild(heroCard);
    if (AUDIO_ON) {
      const heroListen = listenButton(vp, vod.index, false);
      heroListen.classList.add('hero-listen');
      hero.appendChild(heroListen);
    }
    main.appendChild(hero);

    /* كمّل من حيث وقفت */
    const last = store.get('atlal:last', null);
    if (last && POEMS[last.poem] && POEMS[last.poem].verses[last.index]) {
      const lp = POEMS[last.poem];
      const resume = el('button', 'card resume');
      const pct = Math.round(100 * (last.index + 1) / lp.verses.length);
      resume.innerHTML =
        '<span class="play"><svg width="16" height="16" viewBox="0 0 24 24"><path d="M8 5v14l11-7Z" fill="#fff8e7" transform="scale(-1,1) translate(-24,0)"/></svg></span>' +
        '<span style="flex:1"><b>كمّل من حيث وقفت</b>' +
        '<span>' + esc(lp.meta.title) + ' — البيت ' + arNum(lp.verses[last.index].n) + ' من ' + arNum(lp.verses.length) + '</span>' +
        '<span class="bar" style="display:block"><i style="width:' + pct + '%"></i></span></span>';
      resume.addEventListener('click', () => openReader(last.poem, last.index));
      main.appendChild(resume);
    }

    const total = POEMS.reduce((a, p) => a + p.verses.length, 0);
    const sec = el('div', 'sec-title', '<h2>المكتبة</h2><span>' + arNum(POEMS.length) + ' معلقات · ' + arNum(total) + ' بيتًا</span>');
    main.appendChild(sec);

    const favs = getFavs();
    const poetsGrid = el('div', 'poets');
    main.appendChild(poetsGrid);
    POEMS.forEach((p, i) => {
      const inf = info(p);
      const favCount = favs.filter(k => k.indexOf(p.id + ':') === 0).length;
      const card = el('button', 'card poet');
      card.style.setProperty('--acc', inf.accent);
      card.innerHTML =
        '<svg class="cols" width="40" height="40" style="color:' + inf.accent + '"><use href="#mark"/></svg>' +
        '<span class="info"><h3>' + esc(p.meta.poet) + '</h3>' +
        '<span class="meta">بحر ' + esc(p.meta.meter) + ' · ' + arNum(p.verses.length) + ' بيتًا · قافية ' + esc(rhymeOf(p)) + '</span>' +
        '<span class="open">' + esc(verseHalves(p.verses[0])[0]) + '</span></span>' +
        (favCount ? '<span class="favcount">' + icon('i-heart', 17) + arNum(favCount) + '</span>' : '');
      card.addEventListener('click', () => openPoet(i));
      poetsGrid.appendChild(card);
    });

  }

  /* ================= صفحة الشاعر ================= */
  function renderPoet(main) {
    const p = P(), inf = info(p);
    const back = el('button', 'back', icon('i-back', 16) + ' المكتبة');
    back.addEventListener('click', goBack);
    main.appendChild(back);

    const hero = el('article', 'card poet-hero');
    const th = threadsRow([16, 26, 14, 30, 18, 24, 15]);
    th.style.maxWidth = '220px'; th.style.margin = '0 auto 2px';
    hero.appendChild(th);
    hero.appendChild(el('h1', null, esc(p.meta.short || p.meta.poet)));
    if (inf.epithet) hero.appendChild(el('p', 'epithet', esc(inf.epithet)));
    const chips = el('div', 'chips');
    ['بحر ' + p.meta.meter, 'قافية ' + rhymeOf(p), arNum(p.verses.length) + ' بيتًا']
      .forEach(t => chips.appendChild(el('span', 'chip', esc(t))));
    hero.appendChild(chips);
    hero.insertAdjacentHTML('beforeend', dunesSVG(inf.accent));
    main.appendChild(hero);

    if (inf.bio) main.appendChild(el('article', 'card bio', esc(inf.bio)));

    if (inf.themes.length) {
      const j = el('article', 'card journey');
      j.appendChild(el('h3', null, 'أغراض القصيدة — رحلة المعلقة'));
      const nodes = el('ol', 'journey-list');
      inf.themes.forEach(t => {
        const step = el('li', 'journey-step');
        step.innerHTML = '<span class="journey-node" aria-hidden="true"></span>' +
          '<span class="journey-label">' + esc(t) + '</span>';
        nodes.appendChild(step);
      });
      j.appendChild(nodes);
      main.appendChild(j);
    }

    const last = store.get('atlal:last', null);
    const resumeIdx = (last && last.poem === state.poem) ? last.index : 0;
    const cta = el('div', 'cta-row');
    const readBtn = el('button', 'cta main', icon('i-book', 19) + (resumeIdx > 0 ? ' كمّل القراءة' : ' ابدأ القراءة'));
    readBtn.addEventListener('click', () => openReader(state.poem, resumeIdx));
    cta.appendChild(readBtn);
    main.appendChild(cta);

    const favCount = getFavs().filter(k => k.indexOf(p.id + ':') === 0).length;
    const sum = el('article', 'card prog-sum');
    /* Arabic-Indic ٠ renders as a tiny dot in the display serif, so the
       zero states use readable words instead of a broken-looking numeral. */
    sum.innerHTML =
      '<div><b>' + arNum(p.verses.length) + '</b><span>بيتًا في المعلقة</span></div>' +
      (favCount > 0
        ? '<div><b>' + arNum(favCount) + '</b><span>بيتًا في المفضلة</span></div>'
        : '<div><b class="stat-word">لا شيء بعد</b><span>في المفضلة</span></div>') +
      (resumeIdx > 0
        ? '<div><b>' + arNum(p.verses[resumeIdx].n) + '</b><span>آخر بيت قرأته</span></div>'
        : '<div><b class="stat-word">لم تبدأ بعد</b><span>آخر بيت قرأته</span></div>');
    main.appendChild(sum);

    const idx = el('article', 'card index-card');
    idx.appendChild(el('h3', null, 'فهرس الأبيات'));
    const grid = el('div', 'numgrid');
    p.verses.forEach((v, i) => {
      const b = el('button', 'numbtn' + (isFav(p, v) ? ' fav' : ''), arNum(v.n));
      b.addEventListener('click', () => openReader(state.poem, i));
      grid.appendChild(b);
    });
    idx.appendChild(grid);
    main.appendChild(idx);

    if (p.meta.base || p.meta.baseNote) {
      const bn = el('article', 'card base-note');
      bn.innerHTML = '<b>أصل النص:</b> ' + esc(p.meta.base || '') +
        (p.meta.baseNote ? '<br>' + esc(p.meta.baseNote) : '') +
        (p.meta.missingPages ? '<br>' + esc(p.meta.missingPages) : '');
      main.appendChild(bn);
    }
    const weave = el('div', 'weave');
    main.appendChild(weave);
  }

  /* ================= القارئ ================= */
  function provLines(v) {
    const frag = document.createDocumentFragment();
    if (v.prov) frag.appendChild(el('div', 'prov', '<b>المصدر:</b> ' + esc(v.prov)));
    if (v.borrowed) frag.appendChild(el('div', 'prov', '<b>بيت مُستدرك:</b> ' + esc(v.borrowed)));
    if (v.reading) frag.appendChild(el('div', 'prov', '<b>ملاحظة قراءة:</b> ' + esc(v.reading)));
    if (v.spell && v.spell.length) {
      const n = v.spell.reduce((a, b) => a + b.n, 0);
      const cnt = n === 1 ? 'كلمة واحدة' : (n === 2 ? 'كلمتان' : n + ' كلمات');
      const groups = [];
      v.spell.forEach(x => {
        let g = groups.find(y => y.to === x.to);
        if (!g) { g = { to: x.to, froms: [], why: x.why }; groups.push(g); }
        g.froms.push(x.from);
      });
      const parts = groups.map(g =>
        '«' + g.froms.map(esc).join('»، «') + '»، والصواب: «' + esc(g.to) + '»' + (g.why ? ' (' + esc(g.why) + ')' : '')
      ).join(' · ');
      frag.appendChild(el('div', 'prov', '<b>تصحيح إملائي:</b> ' + cnt + ' — ' + parts));
    }
    return frag;
  }

  function layer(title, iconId, open, buildBody, cls) {
    const panel = el('article', 'card panel' + (cls ? ' ' + cls : '') + (open ? ' open' : ''));
    const head = el('button', 'p-head',
      '<span class="p-ico">' + icon(iconId, 20) + '</span><h3>' + esc(title) + '</h3>' + icon('i-chev', 18).replace('<svg', '<svg class="chev"'));
    head.addEventListener('click', () => panel.classList.toggle('open'));
    const body = el('div', 'p-body');
    buildBody(body);
    panel.appendChild(head); panel.appendChild(body);
    return panel;
  }

  function verseLayers(v) {
    const frag = document.createDocumentFragment();
    if (v.sharh) {
      frag.appendChild(layer('الشرح' + (v.page ? ' · الزوزني ص' + arNum(v.page) : ''), 'i-scroll', true, b => {
        b.appendChild(el('p', null, esc(v.sharh)));
      }, 'layer-sharh'));
    } else {
      frag.appendChild(layer('الشرح', 'i-scroll', true, b => {
        b.appendChild(el('p', 'fine', 'لا شرح لهذا البيت في طبعة الزوزني.'));
      }, 'layer-sharh'));
    }
    const hasGloss = v.gloss && v.gloss.length;
    if (hasGloss || v.ghareeb) {
      frag.appendChild(layer('غريب الألفاظ', 'i-gloss', false, b => {
        if (hasGloss) {
          const dl = el('dl', 'gloss');
          v.gloss.forEach(pair => {
            dl.appendChild(el('dt', null, esc(pair[0])));
            dl.appendChild(el('dd', null, esc(pair[1])));
          });
          b.appendChild(dl);
        } else {
          b.appendChild(el('p', null, esc(v.ghareeb)));
        }
      }, 'layer-gloss'));
    }
    if (v.variants && v.variants.length) {
      frag.appendChild(layer('فروق النسخ', 'i-var', false, b => {
        v.variants.forEach(t => b.appendChild(el('div', 'vline', esc(t))));
        b.appendChild(el('p', 'fine', 'أُبقي نصّ الأصل كما هو، ولم يُغيَّر فيه حرف.'));
      }, 'layer-wide'));
    }
    if (v.textFixes && v.textFixes.length) {
      frag.appendChild(layer('تصحيح ضبط موثَّق', 'i-var', false, b => {
        v.textFixes.forEach(f => {
          b.appendChild(el('p', null, '«' + esc(f.to) + '» بدل «' + esc(f.from) + '»'));
          b.appendChild(el('p', 'fine', esc(f.why)));
        });
      }, 'layer-wide'));
    }
    return frag;
  }

  function setVscale(x) {
    state.vscale = Math.max(0.8, Math.min(1.35, Math.round(x * 1000) / 1000));
    store.set('atlal:vscale', state.vscale);
    applySettings();
  }

  /* verse actions inside an expanded row: favorite + text share + image card */
  function verseActions(p, v, row) {
    const tools = el('div', 'verse-actions');
    const fav = el('button', 'tool-btn' + (isFav(p, v) ? ' on' : ''), icon('i-heart', 19) + '<span>مفضلة</span>');
    fav.addEventListener('click', e => {
      e.stopPropagation();
      const on = toggleFav(p, v);
      fav.classList.toggle('on', on);
      const mark = row.querySelector('.favmark');
      if (mark) mark.classList.toggle('hidden', !on);
    });
    const share = el('button', 'tool-btn', icon('i-share', 19) + '<span>مشاركة</span>');
    share.addEventListener('click', e => {
      e.stopPropagation();
      const h = verseHalves(v);
      const text = h[0] + ' ◆ ' + h[1] + '\n— ' + p.meta.poet + '، ' + p.meta.title + ' (البيت ' + v.n + ')';
      if (window.Android && Android.shareText) { try { Android.shareText(text); return; } catch (err) {} }
      if (navigator.share) navigator.share({ text }).catch(() => {});
    });
    const card = el('button', 'tool-btn', icon('i-card', 19) + '<span>بطاقة</span>');
    card.addEventListener('click', e => { e.stopPropagation(); openCard(p, v); });
    if (AUDIO_ON) tools.appendChild(listenButton(p, p.verses.indexOf(v), true));
    tools.appendChild(fav); tools.appendChild(share); tools.appendChild(card);
    return tools;
  }


  /* ================= بطاقة البيت المصوّرة =================
     Approved design (2026-12-25): illustrated night ruins, darkened in
     canvas (moonlight mood), NO gold frame, bright clear text only:
     أطلال + gold divider + صدر/عجز + poet name. Nothing else. */
  const CARD_W = 1080, CARD_H = 1920;
  function fitSize(ctx, text, family, weight, base, maxW) {
    let size = base;
    ctx.font = weight + ' ' + size + 'px ' + family;
    while (size > 30 && ctx.measureText(text).width > maxW) {
      size -= 2;
      ctx.font = weight + ' ' + size + 'px ' + family;
    }
    return size;
  }
  function drawCard(ctx, bg, sadr, ajuz, poet) {
    ctx.drawImage(bg, 0, 0, CARD_W, CARD_H);
    ctx.fillStyle = 'rgba(10,14,34,0.28)';
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    let g = ctx.createLinearGradient(0, 0, 0, 850);
    g.addColorStop(0, 'rgba(6,8,20,0.55)');
    g.addColorStop(1, 'rgba(6,8,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, 850);
    g = ctx.createLinearGradient(0, 1500, 0, CARD_H);
    g.addColorStop(0, 'rgba(6,6,14,0)');
    g.addColorStop(1, 'rgba(6,6,14,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 1500, CARD_W, CARD_H - 1500);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    try { ctx.direction = 'rtl'; } catch (e) {}
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    ctx.fillStyle = '#e8c46a';
    ctx.font = '700 88px ArefRuqaa';
    ctx.fillText('أطلال', CARD_W / 2, 190);

    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(216,178,92,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(360, 274); ctx.lineTo(720, 274);
    ctx.stroke();
    ctx.fillStyle = '#d8b25c';
    ctx.beginPath();
    ctx.moveTo(540, 260); ctx.lineTo(554, 274); ctx.lineTo(540, 288); ctx.lineTo(526, 274);
    ctx.closePath(); ctx.fill();

    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#fcf3da';
    fitSize(ctx, sadr, 'Scheherazade', 700, 66, 940);
    ctx.fillText(sadr, CARD_W / 2, 440);
    fitSize(ctx, ajuz, 'Scheherazade', 700, 66, 940);
    ctx.fillText(ajuz, CARD_W / 2, 555);

    ctx.fillStyle = '#e8c46a';
    fitSize(ctx, poet, 'ArefRuqaa', 700, 52, 940);
    ctx.fillText(poet, CARD_W / 2, 1820);
  }

  function openCard(p, v) {
    const old = document.querySelector('.card-modal');
    if (old && old.remove) old.remove();
    const halves = verseHalves(v);
    const fileName = 'atlal-' + p.id + '-' + v.n + '.png';
    let pngB64 = null;

    const modal = el('div', 'card-modal');
    const sheet = el('div', 'card-sheet');
    sheet.appendChild(el('h3', null, 'بطاقة البيت'));
    const preview = el('img', 'card-preview hidden');
    preview.setAttribute('alt', 'بطاقة البيت');
    sheet.appendChild(preview);
    const status = el('p', 'card-status', 'جارٍ تجهيز البطاقة…');
    sheet.appendChild(status);
    const btns = el('div', 'card-btns');
    const shareBtn = el('button', 'btn main', icon('i-share', 18) + ' مشاركة');
    const saveBtn = el('button', 'btn', icon('i-download', 18) + ' حفظ');
    const closeBtn = el('button', 'btn', icon('i-close', 18) + ' إغلاق');
    shareBtn.disabled = true; saveBtn.disabled = true;
    btns.appendChild(shareBtn); btns.appendChild(saveBtn); btns.appendChild(closeBtn);
    sheet.appendChild(btns);
    modal.appendChild(sheet);
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
    closeBtn.addEventListener('click', () => modal.remove());
    document.body.appendChild(modal);

    shareBtn.addEventListener('click', () => {
      if (!pngB64) return;
      if (window.Android && Android.shareImage) {
        try { Android.shareImage(pngB64, fileName); return; } catch (err) {}
      }
      if (navigator.share && window.File) {
        try {
          const bin = atob(pngB64), bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const file = new File([bytes], fileName, { type: 'image/png' });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file] }).catch(() => {});
            return;
          }
        } catch (err) {}
      }
      status.textContent = 'المشاركة غير متاحة هنا — جرّب «حفظ».';
    });
    saveBtn.addEventListener('click', () => {
      if (!pngB64) return;
      if (window.Android && Android.saveImage) {
        let res = '';
        try { res = Android.saveImage(pngB64, fileName); } catch (err) { res = 'error'; }
        if (res === 'ok') status.textContent = 'اتحفظت البطاقة في الصور ✓';
        else if (res === 'unsupported') status.textContent = 'حفظ الصور محتاج أندرويد ١٠ أو أحدث — استخدم «مشاركة» واحفظها من هناك.';
        else status.textContent = 'تعذّر حفظ البطاقة — جرّب «مشاركة».';
        return;
      }
      const a = el('a');
      a.href = 'data:image/png;base64,' + pngB64;
      a.setAttribute('download', fileName);
      document.body.appendChild(a);
      a.click();
      a.remove();
      status.textContent = 'بدأ تنزيل البطاقة ✓';
    });

    const fontsReady = (document.fonts && document.fonts.load)
      ? Promise.all([window.ATLAL_ASSETS_READY || Promise.resolve(),
          document.fonts.load('700 88px ArefRuqaa', 'أطلال'),
          document.fonts.load('700 66px Scheherazade', halves[0])
        ]).catch(() => {})
      : Promise.resolve();
    const bgReady = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = window.ATLAL_CARD_BG || 'img/card-bg.jpg';
    });
    Promise.all([fontsReady, bgReady]).then(([, bg]) => {
      const canvas = el('canvas');
      canvas.width = CARD_W; canvas.height = CARD_H;
      drawCard(canvas.getContext('2d'), bg, halves[0], halves[1], p.meta.poet);
      const url = canvas.toDataURL('image/png');
      pngB64 = url.split(',')[1] || '';
      preview.src = url;
      preview.classList.remove('hidden');
      status.textContent = '';
      shareBtn.disabled = false; saveBtn.disabled = false;
    }).catch(() => {
      status.textContent = 'تعذّر تجهيز البطاقة.';
    });
  }

  /* ================= إلقاء صوتي =================
     Pre-generated recitation (storyteller voice, full diacritics as stored),
     one MP3 per verse. In the Android app they ship as local files under
     audio/<poem-id>/NNN.mp3. On the website (docs/ sets
     ATLAL_AUDIO_BUNDLE=true) each poem ships as one base64 text bundle
     audio/<poem-id>.txt (one verse per line), fetched lazily on first
     listen and decoded to Blob URLs in memory. */
  const AUDIO_ON = window.ATLAL_AUDIO !== false;
  const AUDIO_BUNDLE = !!window.ATLAL_AUDIO_BUNDLE;
  const audioSrc = (poem, v) => (window.ATLAL_AUDIO_BASE || 'audio/') + poem.id + '/' +
    String(v.n).padStart(3, '0') + '.mp3';
  const bundles = {};   // poemId -> {lines:[b64], urls:{index:blobUrl}} | 'loading'
  const bundleWaiters = {};
  function loadBundle(poem) {
    if (bundles[poem.id] && bundles[poem.id] !== 'loading')
      return Promise.resolve(bundles[poem.id]);
    if (bundleWaiters[poem.id]) return bundleWaiters[poem.id];
    bundles[poem.id] = 'loading';
    bundleWaiters[poem.id] = fetch((window.ATLAL_AUDIO_BASE || 'audio/') + poem.id + '.txt')
      .then(r => { if (!r.ok) throw new Error('bundle ' + r.status); return r.text(); })
      .then(t => {
        const b = { lines: t.trim().split('\n'), urls: {} };
        bundles[poem.id] = b;
        delete bundleWaiters[poem.id];
        return b;
      })
      .catch(e => { delete bundles[poem.id]; delete bundleWaiters[poem.id]; throw e; });
    return bundleWaiters[poem.id];
  }
  function bundleUrl(poem, index) {
    const b = bundles[poem.id];
    if (!b || b === 'loading' || !b.lines[index]) return null;
    if (!b.urls[index]) {
      const bin = atob(b.lines[index]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      b.urls[index] = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    }
    return b.urls[index];
  }
  const player = { audio: null, poemId: null, index: -1, mode: 'single', playing: false, loading: false, token: 0 };
  const listenBtns = [];   // {btn, poemId, index, label}
  let playAllBtn = null, readerRows = [];
  function refreshAudioUI() {
    listenBtns.forEach(x => {
      const active = player.poemId === x.poemId && player.index === x.index;
      x.btn.classList.toggle('on', active && player.playing);
      x.btn.innerHTML = icon(active && player.playing ? 'i-pause' : 'i-play', 19) +
        (x.label ? '<span>' + (active && player.loading ? 'جارٍ التحميل…' :
          active && player.playing ? 'إيقاف' : 'استمع') + '</span>' : '');
    });
    if (playAllBtn) {
      const on = player.mode === 'all' && player.playing;
      playAllBtn.classList.toggle('on', on);
      playAllBtn.innerHTML = icon(on ? 'i-pause' : 'i-play', 19) +
        '<span>' + (player.loading && player.mode === 'all' ? 'جارٍ التحميل…' :
          on ? 'إيقاف' : 'تشغيل القصيدة') + '</span>';
    }
    readerRows.forEach((row, i) => {
      row.classList.toggle('playing',
        player.playing && player.poemId === P().id && player.index === i);
    });
  }
  function stopAudio() {
    player.token++;
    if (player.audio) { try { player.audio.pause(); } catch (e) {} }
    player.playing = false; player.loading = false; player.mode = 'single';
    refreshAudioUI();
  }
  function startVerse(poem, index, mode) {
    const v = poem.verses[index];
    if (!v) { stopAudio(); return; }
    if (!player.audio) {
      player.audio = new Audio();
      player.audio.addEventListener('ended', () => {
        if (player.mode === 'all') {
          const p = POEMS.find(x => x.id === player.poemId);
          if (p && player.index + 1 < p.verses.length) {
            startVerse(p, player.index + 1, 'all');
            const row = readerRows[player.index];
            if (row && row.scrollIntoView) row.scrollIntoView({ block: 'center' });
            return;
          }
        }
        player.playing = false; player.mode = 'single'; refreshAudioUI();
      });
      player.audio.addEventListener('error', () => {
        player.playing = false; player.mode = 'single'; refreshAudioUI();
      });
    }
    player.poemId = poem.id; player.index = index; player.mode = mode;
    const token = ++player.token;
    const play = src => {
      if (token !== player.token) return;
      player.loading = false;
      player.audio.src = src;
      player.playing = true;
      const pr = player.audio.play();
      if (pr && pr.catch) pr.catch(() => { player.playing = false; refreshAudioUI(); });
      refreshAudioUI();
    };
    if (AUDIO_BUNDLE) {
      const ready = bundleUrl(poem, index);
      if (ready) { play(ready); return; }
      player.loading = true; player.playing = false; refreshAudioUI();
      loadBundle(poem).then(() => {
        const url = bundleUrl(poem, index);
        if (url) play(url);
        else if (token === player.token) { player.loading = false; refreshAudioUI(); }
      }).catch(() => {
        if (token === player.token) { player.loading = false; player.playing = false; refreshAudioUI(); }
      });
      return;
    }
    play(audioSrc(poem, v));
  }
  function toggleVerse(poem, index) {
    if (player.loading && player.poemId === poem.id && player.index === index) { stopAudio(); return; }
    if (player.poemId === poem.id && player.index === index && player.audio && player.audio.src) {
      if (player.playing) { player.audio.pause(); player.playing = false; }
      else {
        player.playing = true;
        const pr = player.audio.play();
        if (pr && pr.catch) pr.catch(() => { player.playing = false; refreshAudioUI(); });
      }
      player.mode = 'single';
      refreshAudioUI();
      return;
    }
    startVerse(poem, index, 'single');
  }
  function togglePlayAll() {
    if (player.loading && player.mode === 'all') { stopAudio(); return; }
    if (player.mode === 'all' && player.playing) { stopAudio(); return; }
    startVerse(P(), state.index, 'all');
    const row = readerRows[player.index];
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'center' });
  }
  function listenButton(poem, index, label) {
    const b = el('button', label ? 'tool-btn listen-btn' : 'icon-btn listen-btn',
      icon('i-play', 19) + (label ? '<span>استمع</span>' : ''));
    b.title = 'استمع للبيت';
    b.setAttribute('aria-label', 'استمع للبيت');
    b.addEventListener('click', e => { e.stopPropagation(); toggleVerse(poem, index); });
    listenBtns.push({ btn: b, poemId: poem.id, index, label: !!label });
    return b;
  }

  /* scroll tracking for the poem page (removed on every render) */
  let readerScroll = null;
  function clearReaderScroll() {
    if (readerScroll) { window.removeEventListener('scroll', readerScroll); readerScroll = null; }
  }

  /* القصيدة كلها صفحة واحدة: أبيات متتالية، الصدر قصاد العجز */
  function renderReader(main) {
    const p = P();
    const jump = state.jump; state.jump = false;

    const sticky = el('div', 'read-sticky');
    const top = el('div', 'read-top');
    const back = el('button', 'back', icon('i-back', 16));
    back.style.margin = '0';
    back.addEventListener('click', goBack);
    top.appendChild(back);
    const titleWrap = el('div', 'read-title');
    titleWrap.innerHTML = '<h1>' + esc(p.meta.title) + '</h1><span>' + esc(p.meta.poet) + ' · بحر ' + esc(p.meta.meter) + '</span>';
    top.appendChild(titleWrap);
    const pos = el('span', 'pos', 'البيت ' + arNum(p.verses[state.index].n) + ' من ' + arNum(p.verses.length));
    top.appendChild(pos);
    sticky.appendChild(top);

    const bar = el('div', 'read-bar');
    const barFill = el('i');
    barFill.style.width = Math.round(100 * (state.index + 1) / p.verses.length) + '%';
    bar.appendChild(barFill);
    sticky.appendChild(bar);

    const tools = el('div', 'reader-tools');
    const idxBtn = el('button', 'tool-btn', 'فهرس الأبيات');
    const spacer = el('span', 'spacer');
    const minus = el('button', 'tool-btn', '<span class="aa">أ−</span>');
    minus.title = 'تصغير الخط';
    minus.addEventListener('click', () => setVscale(state.vscale - 0.075));
    const plus = el('button', 'tool-btn', '<span class="aa">أ+</span>');
    plus.title = 'تكبير الخط';
    plus.addEventListener('click', () => setVscale(state.vscale + 0.075));
    const dia = el('button', 'tool-btn' + (state.diacritics ? ' on' : ''), 'التشكيل');
    dia.title = 'إظهار/إخفاء تشكيل الأبيات';
    dia.addEventListener('click', () => {
      state.diacritics = !state.diacritics;
      store.set('atlal:diacritics', state.diacritics);
      state.jump = true;               // re-render lands back on the same verse
      render();
    });
    tools.appendChild(idxBtn);
    if (AUDIO_ON) {
      playAllBtn = el('button', 'tool-btn playall-btn', icon('i-play', 19) + '<span>تشغيل القصيدة</span>');
      playAllBtn.addEventListener('click', togglePlayAll);
      tools.appendChild(playAllBtn);
    }
    tools.appendChild(spacer);
    tools.appendChild(minus); tools.appendChild(plus); tools.appendChild(dia);
    sticky.appendChild(tools);

    const idxPanel = el('div', 'read-index hidden');
    const grid = el('div', 'numgrid');
    p.verses.forEach((v, i) => {
      const b = el('button', 'numbtn' + (isFav(p, v) ? ' fav' : ''), arNum(v.n));
      b.addEventListener('click', () => {
        idxPanel.classList.add('hidden');
        idxBtn.classList.remove('on');
        scrollToVerse(i, true);
      });
      grid.appendChild(b);
    });
    idxPanel.appendChild(grid);
    sticky.appendChild(idxPanel);
    idxBtn.addEventListener('click', () => {
      const open = idxPanel.classList.toggle('hidden') === false;
      idxBtn.classList.toggle('on', open);
    });
    main.appendChild(sticky);

    const page = el('section', 'card poem-page');
    const rows = [];
    p.verses.forEach((v, i) => {
      const h = verseHalves(v);
      const row = el('article', 'vrow' + (i % 2 ? ' alt' : ''));
      row.dataset.i = i;
      const cols = el('div', 'vcols');
      const numWrap = el('span', 'vnumwrap');
      numWrap.appendChild(el('span', 'vnum', arNum(v.n)));
      numWrap.appendChild(el('span', 'favmark' + (isFav(p, v) ? '' : ' hidden'), icon('i-heart', 12)));
      cols.appendChild(numWrap);
      cols.appendChild(el('span', 'hemi sadr', esc(disp(h[0]))));
      const sep = el('span', 'vsep', '◆');
      sep.setAttribute('aria-hidden', 'true');
      cols.appendChild(sep);
      cols.appendChild(el('span', 'hemi ajuz', esc(disp(h[1]))));
      cols.addEventListener('click', () => toggleExpand(i));
      row.appendChild(cols);
      const exp = el('div', 'vexpand hidden');
      row.appendChild(exp);
      page.appendChild(row);
      rows.push(row);
    });
    readerRows = rows;
    main.appendChild(page);
    main.appendChild(el('p', 'soon', 'نهاية ' + esc(p.meta.title) + ' — ' + arNum(p.verses.length) + ' بيتًا'));

    function buildExpand(i) {
      const v = p.verses[i], exp = rows[i].querySelector('.vexpand');
      if (exp.dataset.built) return;
      exp.dataset.built = '1';
      exp.appendChild(provLines(v));
      exp.appendChild(verseActions(p, v, rows[i]));
      exp.appendChild(verseLayers(v));
    }
    function setExpanded(i) {
      rows.forEach((r, j) => {
        r.classList.toggle('open', j === i);
        r.querySelector('.vexpand').classList.toggle('hidden', j !== i);
      });
      state.expanded = i;
      if (i >= 0) buildExpand(i);
    }
    function toggleExpand(i) {
      const opening = state.expanded !== i;
      setExpanded(opening ? i : -1);
      state.index = i; saveLast();
      pos.textContent = 'البيت ' + arNum(p.verses[i].n) + ' من ' + arNum(p.verses.length);
      barFill.style.width = Math.round(100 * (i + 1) / p.verses.length) + '%';
    }
    function scrollToVerse(i, highlight) {
      const row = rows[i];
      if (!row) return;
      state.index = i; saveLast();
      row.scrollIntoView({ block: 'center' });
      if (highlight) {
        row.classList.remove('flash');
        void row.offsetWidth;          // restart the animation
        row.classList.add('flash');
        setTimeout(() => row.classList.remove('flash'), 1800);
      }
    }

    refreshAudioUI();
    if (state.expanded >= 0) setExpanded(state.expanded);
    if (state.index > 0 || jump) {
      requestAnimationFrame(() => scrollToVerse(state.index, jump));
    }

    /* sticky progress: current top verse follows the scroll */
    let ticking = false;
    readerScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const line = (sticky.offsetHeight || 120) + 30;
        let cur = 0;
        for (let i = 0; i < rows.length; i++) {
          if (rows[i].getBoundingClientRect().top <= line) cur = i; else break;
        }
        if (cur !== state.index) {
          state.index = cur; saveLast();
          pos.textContent = 'البيت ' + arNum(p.verses[cur].n) + ' من ' + arNum(p.verses.length);
          barFill.style.width = Math.round(100 * (cur + 1) / p.verses.length) + '%';
        }
      });
    };
    window.addEventListener('scroll', readerScroll, { passive: true });
  }

  /* ================= المفضلة ================= */
  function renderFavorites(main) {
    const back = el('button', 'back', icon('i-back', 16) + ' المكتبة');
    back.addEventListener('click', goBack);
    main.appendChild(back);
    const head = el('div', 'screen-head');
    head.innerHTML = '<h1>المفضلة</h1><p>الأبيات التي علّمتها بالقلب في القارئ.</p>';
    main.appendChild(head);
    const favs = getFavs();
    if (!favs.length) {
      const empty = el('article', 'card empty');
      empty.innerHTML = icon('i-heart', 44) + '<p>لا أبيات مفضلة بعد.<br>اضغط أي بيت في القصيدة ثم القلب لتعليمه هنا.</p>';
      main.appendChild(empty);
      return;
    }
    favs.forEach(k => {
      const [pid, nStr] = k.split(':');
      const pi = POEMS.findIndex(x => x.id === pid);
      if (pi < 0) return;
      const p = POEMS[pi];
      const vi = p.verses.findIndex(x => String(x.n) === nStr);
      if (vi < 0) return;
      const v = p.verses[vi];
      const item = el('div', 'card fav-item');
      const infoDiv = el('button', 'info');
      infoDiv.style.textAlign = 'right';
      infoDiv.innerHTML = '<span class="verse-txt">' + esc(verseHalves(v)[0]) + ' ◆ ' + esc(verseHalves(v)[1]) + '</span>' +
        '<span class="meta">' + esc(p.meta.poet) + ' · البيت ' + arNum(v.n) + '</span>';
      infoDiv.addEventListener('click', () => openReader(pi, vi));
      const rm = el('button', 'icon-btn on', icon('i-heart', 20));
      rm.title = 'إزالة من المفضلة';
      rm.addEventListener('click', () => { toggleFav(p, v); render(); });
      item.appendChild(infoDiv); item.appendChild(rm);
      main.appendChild(item);
    });
  }

  /* ================= العروض ================= */
  function renderProsody(main) {
    const head = el('div', 'screen-head');
    head.innerHTML = '<h1>العروض</h1><p>الصق أي بيت مشكول، وسيستخرج المحلّل بحره وتقطيعه على قواعد الخليل. افصل الشطرين بعلامة ◆.</p>';
    main.appendChild(head);

    const box = el('article', 'card form-card');
    box.appendChild(el('h3', null, 'حلّل بيتًا'));
    const ta = el('textarea');
    ta.value = 'قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ ومَنْزِلِ ◆ بِسِقْطِ اللِّوَى بَيْنَ الدَّخُول فَحَوْملِ';
    box.appendChild(ta);
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.max(110, ta.scrollHeight + 4) + 'px'; };
    setTimeout(grow, 30); setTimeout(grow, 300);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(grow);
    ta.addEventListener('input', grow);
    const examples = el('div', 'poemchips');
    examples.style.margin = '12px 0 0';
    POEMS.forEach(pp => {
      const b = el('button', 'pchip', 'مطلع ' + esc(pp.meta.short || ''));
      b.addEventListener('click', () => {
        const h = verseHalves(pp.verses[0]);
        ta.value = h[0] + ' ◆ ' + h[1];
        grow(); run();
      });
      examples.appendChild(b);
    });
    box.appendChild(examples);
    const btn = el('button', 'btn main', 'استخرج البحر والتقطيع');
    btn.style.cssText = 'width:100%;margin-top:13px';
    box.appendChild(btn);
    main.appendChild(box);

    const out = el('article', 'card form-card hidden');
    main.appendChild(out);

    function feetBlock(label, patterns) {
      if (!patterns || !patterns.length) return null;
      const wrap = el('div');
      wrap.appendChild(el('div', 'feet-label', label));
      const row = el('div', 'feet');
      patterns.forEach(pt => {
        const f = el('div', 'foot');
        f.appendChild(el('span', 'fn', esc(footName(pt))));
        f.appendChild(el('span', 'fd', pt));
        row.appendChild(f);
      });
      wrap.appendChild(row);
      return wrap;
    }
    function run() {
      const text = ta.value.replace(/[*◆]/g, ' ◆ ');
      const r = Prosody.analyze(text);
      out.classList.remove('hidden');
      out.innerHTML = '';
      if (r.exact.length) {
        const names = [...new Set(r.exact.map(e => e.meter))];
        out.appendChild(el('h3', null, 'البحر'));
        out.appendChild(el('div', 'meter-name', esc(names[0])));
        const certain = names.length === 1 && !(r.notes && r.notes.length);
        out.appendChild(el('span', 'badge', certain ? 'تطابق تام' : 'غير محسوم'));
        let why;
        if (names.length > 1) why = 'الضبط يوافق أكثر من بحر: ' + names.join(' / ');
        else if (r.notes && r.notes.length) why = 'فيه ' + (r.notes.length === 1 ? 'حرف واحد غير مشكول' : r.notes.length === 2 ? 'حرفان غير مشكولان' : r.notes.length + ' أحرف غير مشكولة') + '، فالنتيجة غير مؤكَّدة';
        else why = 'التفعيلات موافقة للبحر، لكن الضبط قد يحتمل قراءة أخرى';
        out.appendChild(el('p', 'note', esc(why)));
        const s1 = feetBlock('الصدر', r.exact[0].sadr);
        if (s1) out.appendChild(s1);
        const s2 = feetBlock('العجز', r.exact[0].ajuz);
        if (s2) out.appendChild(s2);
        out.appendChild(el('p', 'note', '١ = متحرك، ٠ = ساكن'));
      } else {
        out.appendChild(el('h3', null, 'النتيجة'));
        out.appendChild(el('div', 'meter-name', 'لم يتّضح البحر'));
        out.appendChild(el('p', 'note', 'ضبط البيت لا يوافق بحرًا معروفًا بثقة. راجع التشكيل، أو أضف الشطر الثاني بعد علامة ◆.'));
      }
    }
    btn.addEventListener('click', run);
    if (params.get('demo')) run();
  }

  /* ================= البحث ================= */
  function renderSearch(main) {
    const head = el('div', 'screen-head');
    head.innerHTML = '<h1>البحث</h1><p>ابحث دون تشكيل في الأبيات والشرح وغريب الألفاظ.</p>';
    main.appendChild(head);

    let scopeAll = store.get('atlal:searchAll', true);
    const scope = el('div', 'seg');
    const bAll = el('button', scopeAll ? 'on' : '', 'كل المعلقات');
    const bCur = el('button', scopeAll ? '' : 'on', 'القصيدة الحالية');
    scope.appendChild(bAll); scope.appendChild(bCur);
    main.appendChild(scope);

    const box = el('article', 'card form-card');
    const inp = el('input');
    inp.type = 'text';
    inp.setAttribute('placeholder', 'كلمة أو جزء من بيت…');
    box.appendChild(inp);
    main.appendChild(box);
    const results = el('div');
    main.appendChild(results);

    const verseText = v => strip(verseHalves(v).join(' '));
    const glossText = v => strip((v.gloss || []).map(g => g[0] + ' ' + g[1]).join(' ') + ' ' + (v.ghareeb || ''));

    function run() {
      const q = strip(inp.value.trim());
      results.innerHTML = '';
      if (q.length < 2) {
        results.appendChild(el('p', 'note', 'اكتب حرفين أو أكثر. البحث يشمل الأبيات والشرح وغريب الألفاظ.'));
        return;
      }
      const hits = [];
      const poems = scopeAll ? POEMS : [P()];
      poems.forEach(pp => {
        const pi = POEMS.indexOf(pp);
        pp.verses.forEach((v, vi) => {
          const where = [];
          if (verseText(v).includes(q)) where.push('البيت');
          if (strip(v.sharh || '').includes(q)) where.push('الشرح');
          if (glossText(v).includes(q)) where.push('غريب الألفاظ');
          if (where.length) hits.push({ pi, vi, v, where });
        });
      });
      const sec = el('div', 'sec-title', '<h2>' + (hits.length ? arNum(hits.length) + ' نتيجة' : 'لا نتيجة') + '</h2>');
      results.appendChild(sec);
      if (!hits.length) {
        results.appendChild(el('p', 'note', 'جرّب كلمة أقصر، أو ابحث دون تشكيل.'));
        return;
      }
      hits.slice(0, 60).forEach(({ pi, vi, v, where }) => {
        const pp = POEMS[pi];
        const item = el('button', 'card result');
        item.innerHTML = '<div class="res-num">' + esc(pp.meta.poet) + ' · البيت ' + arNum(v.n) + '</div>' +
          '<div class="verse-txt">' + esc(verseHalves(v)[0]) + ' <span class="sep">◆</span> ' + esc(verseHalves(v)[1]) + '</div>' +
          '<div class="res-where">في: ' + esc(where.join(' · ')) + '</div>';
        item.addEventListener('click', () => openReader(pi, vi));
        results.appendChild(item);
      });
      if (hits.length > 60) results.appendChild(el('p', 'note', 'عُرضت أول ٦٠ نتيجة؛ ضيّق البحث بكلمة أطول.'));
    }
    const setScope = all => {
      scopeAll = all; store.set('atlal:searchAll', all);
      bAll.classList.toggle('on', all); bCur.classList.toggle('on', !all);
      run();
    };
    bAll.addEventListener('click', () => setScope(true));
    bCur.addEventListener('click', () => setScope(false));
    inp.addEventListener('input', run);
    const pre = params.get('q');
    if (pre) inp.value = pre;
    run();
  }

  /* ================= خريطة الأماكن ================= */
  const PLACES = window.PLACES || [];
  const placePoemIdx = pl => POEMS.findIndex(p => p.id === pl.poem);
  const placeVerseIdx = pl => {
    const pi = placePoemIdx(pl);
    return pi < 0 ? -1 : POEMS[pi].verses.findIndex(v => v.n === pl.verse);
  };

  function renderMap(main) {
    const head = el('div', 'screen-head');
    head.innerHTML = '<h1>خريطة الأماكن</h1><p>مواضع وردت في أبيات المعلقات، ملوّنة بلون كل شاعر. اضغط أي موضع لترى بيته، ثم افتحه في القصيدة.</p>';
    main.appendChild(head);

    /* poet filter chips */
    const chips = el('div', 'poemchips map-chips');
    const chipDefs = [{ id: 'all', label: 'الكل' }].concat(
      POEMS.map(p => ({ id: p.id, label: p.meta.short || p.meta.poet })));
    chipDefs.forEach(c => {
      const b = el('button', 'pchip' + (state.mapFilter === c.id ? ' on' : ''), esc(c.label));
      if (c.id !== 'all') b.style.setProperty('--acc', info(POEMS[placePoemIdx({ poem: c.id })]).accent);
      b.addEventListener('click', () => { state.mapFilter = c.id; render(); });
      chips.appendChild(b);
    });
    main.appendChild(chips);

    /* schematic desert scene */
    const map = el('section', 'card map-card');
    const scene = el('div', 'map-scene');
    scene.innerHTML =
      '<svg class="map-bg" viewBox="0 0 400 520" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="mapsky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="var(--gold)" stop-opacity=".14"/>' +
      '<stop offset=".55" stop-color="var(--gold)" stop-opacity=".04"/>' +
      '<stop offset="1" stop-color="var(--gold)" stop-opacity=".20"/></linearGradient></defs>' +
      '<rect width="400" height="520" fill="url(#mapsky)"/>' +
      /* faint route thread wandering the named places */
      '<path d="M120 57 C150 90 170 120 204 213 C230 260 250 300 240 333 C225 375 170 420 136 437 C120 455 110 468 104 468" fill="none" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="5 6" opacity=".45"/>' +
      '<path d="M332 73 C320 130 300 180 284 192 C270 240 296 300 364 322" fill="none" stroke="var(--gold)" stroke-width="1.6" stroke-dasharray="5 6" opacity=".35"/>' +
      /* dune horizons */
      '<path d="M0 470 C80 438 150 478 225 458 C300 438 350 468 400 452 L400 520 L0 520 Z" fill="var(--gold)" opacity=".16"/>' +
      '<path d="M0 496 C90 468 170 502 250 486 C320 472 360 494 400 484 L400 520 L0 520 Z" fill="var(--gold)" opacity=".22"/>' +
      '<path d="M0 300 C60 282 110 306 165 294" fill="none" stroke="var(--gold)" stroke-width="1.4" opacity=".28"/>' +
      '<path d="M250 120 C300 104 350 126 400 112" fill="none" stroke="var(--gold)" stroke-width="1.4" opacity=".28"/>' +
      /* broken columns / ruin marks */
      '<g stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round" opacity=".42">' +
      '<path d="M60 486v-16M54 470h12M54 486h12"/><path d="M80 488v-9M75 479h10"/>' +
      '<path d="M338 492v-14M332 478h12M332 492h12"/></g>' +
      /* compass rose */
      '<g transform="translate(356,42)" stroke="var(--gold)" fill="none" stroke-width="1.6">' +
      '<circle r="17" opacity=".55"/><path d="M0-17 L4 0 L0 17 L-4 0 Z" fill="var(--gold)" fill-opacity=".35"/></g>' +
      '</svg>' +
      '<span class="map-compass-n">شمال</span>' +
      '<span class="map-region" style="left:16%;top:6%">الشام</span>' +
      '<span class="map-region" style="left:82%;top:8%">العراق</span>' +
      '<span class="map-region" style="left:52%;top:47%">نجد</span>' +
      '<span class="map-region" style="left:13%;top:55%">الحجاز</span>' +
      '<span class="map-region" style="left:12%;top:79%">تهامة</span>' +
      '<span class="map-region" style="left:76%;top:68%">اليمامة</span>';

    const pinEls = [];
    PLACES.forEach((pl, i) => {
      const pi = placePoemIdx(pl);
      if (pi < 0) return;
      const dim = state.mapFilter !== 'all' && state.mapFilter !== pl.poem;
      const pin = el('button', 'pin' + (pl.major ? ' major' : '') +
        (state.mapSel === i ? ' sel' : '') + (dim ? ' dim' : ''));
      pin.style.left = pl.x + '%';
      pin.style.top = pl.y + '%';
      pin.style.setProperty('--acc', info(POEMS[pi]).accent);
      pin.title = pl.name;
      pin.innerHTML = '<span class="pin-dot"></span>' +
        ((pl.major || state.mapSel === i) ? '<span class="pin-label">' + esc(pl.name) + '</span>' : '');
      pin.addEventListener('click', () => { state.mapSel = i; render(); });
      scene.appendChild(pin);
      pinEls.push(pin);
    });
    map.appendChild(scene);
    map.appendChild(el('p', 'map-disclaimer',
      'مواضع تقريبية على خريطة مرسومة للتقريب، لا خريطة جغرافية دقيقة.'));
    main.appendChild(map);

    /* selected place card */
    const sel = PLACES[state.mapSel];
    if (sel && placePoemIdx(sel) >= 0 && placeVerseIdx(sel) >= 0) {
      const pi = placePoemIdx(sel), vi = placeVerseIdx(sel);
      const p = POEMS[pi], v = p.verses[vi];
      const card = el('article', 'card place-card');
      card.style.setProperty('--acc', info(p).accent);
      card.innerHTML =
        '<div class="place-head"><h3>' + esc(sel.name) + '</h3>' +
        '<span>' + esc(p.meta.poet) + ' · البيت ' + arNum(v.n) + '</span></div>' +
        '<p class="verse-txt">' + esc(disp(verseHalves(v)[0])) +
        ' <span class="sep">◆</span> ' + esc(disp(verseHalves(v)[1])) + '</p>' +
        (sel.note ? '<p class="place-note">' + esc(sel.note) + '</p>' : '');
      const open = el('button', 'btn main place-open', icon('i-book', 18) + ' افتح البيت في القصيدة');
      open.addEventListener('click', () => openReader(pi, vi));
      card.appendChild(open);
      main.appendChild(card);
    } else {
      main.appendChild(el('p', 'note map-hint', 'اضغط أي نقطة على الخريطة، أو اختر موضعًا من القائمة تحتها.'));
    }

    /* places list, same filter */
    const sec = el('div', 'sec-title', '<h2>المواضع</h2><span>' +
      arNum(PLACES.filter(pl => state.mapFilter === 'all' || pl.poem === state.mapFilter).length) + ' موضعًا</span>');
    main.appendChild(sec);
    POEMS.forEach((p, pi) => {
      if (state.mapFilter !== 'all' && state.mapFilter !== p.id) return;
      const mine = PLACES.map((pl, i) => ({ pl, i })).filter(x => x.pl.poem === p.id);
      if (!mine.length) return;
      const group = el('div', 'place-group');
      const gh = el('h3', 'place-group-head', esc(p.meta.poet));
      gh.style.setProperty('--acc', info(p).accent);
      group.appendChild(gh);
      mine.forEach(({ pl, i }) => {
        const row = el('button', 'card place-row' + (state.mapSel === i ? ' sel' : ''));
        row.style.setProperty('--acc', info(p).accent);
        row.innerHTML = '<span class="pin-dot"></span><span class="place-row-name">' + esc(pl.name) + '</span>' +
          '<span class="place-row-verse">البيت ' + arNum(pl.verse) + '</span>';
        row.addEventListener('click', () => {
          state.mapSel = i;
          render();
          window.scrollTo(0, 0);
        });
        group.appendChild(row);
      });
      main.appendChild(group);
    });
    const weave = el('div', 'weave');
    main.appendChild(weave);
  }

  /* ================= render + tabs + init ================= */
  function render() {
    clearReaderScroll();
    if (state.screen !== 'reader' && player.mode === 'all' && player.playing) stopAudio();
    document.querySelectorAll('#tabbar button').forEach(b =>
      b.classList.toggle('on', b.dataset.tab === state.tab));
    const main = $('#main');
    main.innerHTML = '';
    if (state.screen === 'library') renderLibrary(main);
    else if (state.screen === 'poet') renderPoet(main);
    else if (state.screen === 'reader') renderReader(main);
    else if (state.screen === 'favorites') renderFavorites(main);
    else if (state.screen === 'map') renderMap(main);
    else if (state.screen === 'prosody') renderProsody(main);
    else if (state.screen === 'search') renderSearch(main);
  }

  document.querySelectorAll('#tabbar button').forEach(b => b.addEventListener('click', () => {
    const tab = b.dataset.tab;
    if (tab === state.tab && state.screen === tab) return;
    navigate(() => { state.tab = tab; state.screen = tab; });
  }));

  /* deep links for browser preview/testing: ?view=poet|reader|prosody|search&poem=tarafa&v=3&theme=night */
  const pi = POEMS.findIndex(x => x.id === params.get('poem'));
  if (pi >= 0) state.poem = pi;
  const vi = parseInt(params.get('v') || '1', 10);
  state.index = Math.max(0, Math.min(P().verses.length - 1, vi - 1));
  if (params.get('theme')) state.theme = params.get('theme');
  const view = params.get('view');
  if (view === 'poet') { state.tab = 'library'; state.screen = 'poet'; }
  else if (view === 'reader' || view === 'read') { state.tab = 'library'; state.screen = 'reader'; state.jump = true; }
  else if (['map', 'prosody', 'search'].indexOf(view) >= 0) { state.tab = view; state.screen = view; }
  else if (view === 'favorites') { state.tab = 'library'; state.screen = 'favorites'; }

  applySettings();
  stack = [snap()];
  try { history.replaceState({ d: 1 }, ''); } catch (e) {}
  render();
  const sc = parseInt(params.get('scroll') || '0', 10);
  if (sc) setTimeout(() => window.scrollTo(0, sc), 60);
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  /* exposed for the Node logic harness only */
  window.__atlal = { verseOfDay, stripHarakat, strip, POEMS, PLACES, fitSize, drawCard, player, toggleVerse, togglePlayAll, stopAudio, audioSrc, AUDIO_ON };
})();
