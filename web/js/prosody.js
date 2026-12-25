/* ============================================================
   محرّك العروض — مبني على قواعد الخليل بن أحمد (أسباب/أوتاد/تفعيلات)
   Prosody engine for classical Arabic verse.
   Exposes: Prosody.analyze(verseText), Prosody.toDigits(text),
            Prosody.splitHemistichs(text), Prosody.METERS
   ============================================================ */
var Prosody = (function () {
  'use strict';

  // ---------- diacritic codes ----------
  var FATHA = 0x064E, DAMMA = 0x064F, KASRA = 0x0650, SUKUN = 0x0652, SHADDA = 0x0651;
  var TANWIN_F = 0x064B, TANWIN_D = 0x064C, TANWIN_K = 0x064D;
  var MADDA = 0x0653, SUPER_ALEF = 0x0670, TATWEEL = 0x0640;
  var ZWJ = 0x200D, ZWNJ = 0x200C;

  function isMark(c) {
    return (c >= 0x064B && c <= 0x0652) || c === MADDA || c === SUPER_ALEF ||
           (c >= 0x0654 && c <= 0x0658) || (c >= 0x065A && c <= 0x065C) || c === 0x0670;
  }
  function isShortVowel(c) { return c === FATHA || c === DAMMA || c === KASRA; }
  function isTanwin(c) { return c === TANWIN_F || c === TANWIN_D || c === TANWIN_K; }

  var SUN_LETTERS = 'تثدذرزسشصضطظلن';
  var LONG_LETTERS = 'اويىآأإؤئء';

  // ---------- tokenizer: letters with their marks ----------
  function tokenize(s) {
    var toks = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], c = s.charCodeAt(i);
      if (c === TATWEEL || c === ZWJ || c === ZWNJ) continue;
      if (isMark(c)) {
        if (toks.length) toks[toks.length - 1].marks.push(c);
        continue;
      }
      if (/\s/.test(ch)) { toks.push({ base: ' ', marks: [] }); continue; }
      if (/[\u060C\u061B\u061F.,:!?"'«»\-\u2013\u2014()\[\]\/\\|*_]/.test(ch)) {
        // punctuation acts as a word boundary
        if (toks.length && toks[toks.length - 1].base !== ' ') toks.push({ base: ' ', marks: [] });
        continue;
      }
      if (c >= 0x0660 && c <= 0x0669) continue; // arabic-indic digits
      if (c >= 0x06F0 && c <= 0x06F9) continue;
      toks.push({ base: ch, marks: [] });
    }
    // the ل of "ال" is often left unmarked in web texts: restore its sukun
    for (var q = 1; q < toks.length; q++) {
      if (toks[q].base === 'ل' && toks[q].marks.length === 0) {
        var pv = toks[q - 1];
        if (pv && pv.base === 'ا') toks[q].marks.push(SUKUN);
      }
    }

    // word start flags
    var prevSpace = true;
    for (var j = 0; j < toks.length; j++) {
      toks[j].wordStart = (toks[j].base !== ' ') && prevSpace;
      prevSpace = (toks[j].base === ' ');
    }
    return toks;
  }

  function has(t, code) { return t.marks.indexOf(code) >= 0; }

  /* Convert one hemistich (or any text) into a حركات/سكنات string.
     '1' = متحرك, '0' = ساكن.  Returns {digits, notes[]} */
  function toDigits(text, opts) {
    opts = opts || {};
    var toks = tokenize(text);
    var digits = [];
    var notes = [];
    var lastWasVowelEnd = false;

    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (t.base === ' ') continue;

      var nextLetter = null;
      for (var k = i + 1; k < toks.length; k++) { if (toks[k].base !== ' ') { nextLetter = toks[k]; break; } }
      var prevLetter = null;
      for (var k2 = i - 1; k2 >= 0; k2--) { if (toks[k2].base !== ' ') { prevLetter = toks[k2]; break; } }

      // --- lam of the definite article before a sun letter is assimilated
      if (t.base === 'ل' && prevLetter && prevLetter.base === 'ا' && prevLetter.wordStart &&
          nextLetter && SUN_LETTERS.indexOf(nextLetter.base) >= 0) {
        continue;
      }

      // --- alef of "ال" after a one-letter prefix (فَ/وَ/بِ/لِ/كَ) = همزة وصل, elided
      if (t.base === 'ا' && !t.wordStart && nextLetter && nextLetter.base === 'ل' &&
          (has(nextLetter, SUKUN) || has(nextLetter, SHADDA)) ) {
        var pd0 = digits.length ? digits[digits.length - 1] : null;
        if (pd0 === 1) { continue; }
        digits.push(1); continue;
      }

      // --- همزة الوصل (bare alef, word initial)
      if (t.base === 'ا' && t.wordStart) {
        var prevDigit = digits.length ? digits[digits.length - 1] : null;
        var isArticle = nextLetter && (nextLetter.base === 'ل');
        var isWaslWord = isArticle || /^(ابن|ابنة|امرؤ|امرأ|امرئ|اسم|اثن|است|انطلق|اجتمع)/.test(restOfWord(toks, i));
        if (isWaslWord || isArticle) {
          if (prevDigit === 1) { continue; }        // elided in وصل
          if (prevDigit === null) { digits.push(1); continue; } // start of hemistich
          digits.push(1); continue;                  // after a ساكن: pronounced
        }
        // otherwise: bare alef mid-word after a vowel = مد
        if (prevDigit === null) { digits.push(1); continue; }
        digits.push(0); continue;
      }

      // آ = همزة + مدّ
      if (t.base === 'آ') { digits.push(1); digits.push(0); continue; }
      // bare hamza letters without a vowel mark are consonants
      if ('أإؤئء'.indexOf(t.base) >= 0 && t.marks.filter(isShortVowel).length === 0) {
        digits.push(1); continue;
      }

      var short = has(t, FATHA) || has(t, DAMMA) || has(t, KASRA);
      var sukun = has(t, SUKUN);
      var shadda = has(t, SHADDA);
      var tanwin = has(t, TANWIN_F) || has(t, TANWIN_D) || has(t, TANWIN_K);

      // --- long vowel letters with no vowel mark = حرف مد
      if (!short && !tanwin && !sukun && 'اويى'.indexOf(t.base) >= 0) {
        var pv = prevLetter && (has(prevLetter, DAMMA) || has(prevLetter, KASRA) || has(prevLetter, FATHA));
        var prevD = digits.length ? digits[digits.length - 1] : null;
        if (t.base === 'ا' || t.base === 'ى') { digits.push(0); continue; }
        if (t.base === 'و' && prevLetter && has(prevLetter, DAMMA)) { digits.push(0); continue; }
        if (t.base === 'ي' && prevLetter && has(prevLetter, KASRA)) { digits.push(0); continue; }
        if (t.wordStart) { digits.push(1); notes.push('حرف غير مشكول: ' + t.base); continue; }
        if (prevD === 1) { digits.push(0); continue; }   // assume مد
        notes.push('حرف مدّ غير مشكول: ' + t.base);
        digits.push(0); continue;
      }

      if (shadda) {
        digits.push(0);           // the assimilated ساكن
        if (short || tanwin) { digits.push(1); }
        else if (sukun) { /* doubled with sukun: keep single */ digits.pop(); digits.push(0); }
        else { digits.push(1); notes.push('حرف مشدّد بلا حركة: ' + t.base); }
        if (tanwin) digits.push(0);
        continue;
      }

      if (tanwin) { digits.push(1); digits.push(0); continue; }
      if (short) { digits.push(1); continue; }
      if (sukun) { digits.push(0); continue; }

      // --- unmarked letter
      var isLast = !nextLetter;
      if (isLast) { digits.push(0); continue; }
      digits.push(1);
      notes.push('حرف غير مشكول: ' + t.base);
    }

    // تسكين الآخر: close the final syllable
    if (digits.length && digits[digits.length - 1] === 1) digits.push(0);
    // collapse any impossible double سكون caused by waqf
    var s = digits.join('');
    while (s.indexOf('00') >= 0 && opts.allowDoubleSukun !== true) {
      s = s.replace(/00/g, '0');
    }
    return { digits: s, notes: notes };
  }

  function restOfWord(toks, i) {
    var out = '';
    for (var j = i; j < toks.length && toks[j].base !== ' '; j++) out += toks[j].base;
    return out;
  }

  /* ---------- feet (تفعيلات) as 1/0 strings ---------- */
  var FEET = {
    'فعولن':    '11010',   // وتد مجموع + سبب خفيف
    'فعولُ':    '1101',    // مقبوض
    'مفاعيلن':  '1101010', // وتد + سببين
    'مفاعلن':   '110110',  // مقبوض
    'فاعلاتن':  '1011010', // سبب + وتد + سبب
    'فاعلاتُ':  '101101',  // مكفوف
    'فاعلُن':   '10110',
    'فعِلن':    '1110',    // مخبون
    'مستفعلن':  '1010110',
    'متفعلن':   '110110',  // مخبون
    'مفعولن':   '101110',  // مطوي
    'مستفعلُ':  '11110',   // مخبول
    'متفاعلن':  '1110110',
    'متْفاعلن': '1010110', // مضمر
    'متفاعلُ':  '11101',   // موقوص
    'مفاعلتن':  '1101110',
    'مفاعلْتن': '1101010', // معصوب
    'مفعولاتُ': '1010101',
    'مفعولاتْ': '101010',
    'مفتعلن':   '110110',
    'فاع لاتن': '1011010',
    'متفاعلْ':  '111010'
  };

  function foot(name, variants) {
    var arr = [FEET[name]];
    (variants || []).forEach(function (v) { arr.push(FEET[v] || v); });
    return arr;
  }

  /* ---------- metres (بحور) ----------
     each metre: sadr[] and ajuz[] arrays of slot-variant-lists.
     The last slot of each hemistich carries the عروض/ضرب variants. */
  function buildMetres() {
    var M = [];
    function add(name, sadr, ajuz, key) { M.push({ name: name, sadr: sadr, ajuz: ajuz || sadr, key: key }); }

    // الطويل: فعولن مفاعيلن فعولن مفاعلن
    var ta = [
      foot('فعولن', ['فعولُ']),
      foot('مفاعيلن', ['مفاعلن']),
      foot('فعولن', ['فعولُ']),
      foot('مفاعلن', [])
    ];
    add('الطويل', ta, ta);

    // المديد: فاعلاتن فاعلن فاعلاتن
    var md = [foot('فاعلاتن', ['فاعلاتُ']), foot('فاعلُن', ['فعِلن']), foot('فاعلاتن', ['فاعلاتُ'])];
    add('المديد', md, md);

    // البسيط: مستفعلن فاعلن مستفعلن فاعلن
    var bs = [foot('مستفعلن', ['متفعلن', 'مفعولن']), foot('فاعلُن', ['فعِلن']),
              foot('مستفعلن', ['متفعلن', 'مفعولن']), foot('فاعلُن', ['فعِلن'])];
    add('البسيط', bs, bs);

    // الوافر: مفاعلتن مفاعلتن فعولن
    var wf = [foot('مفاعلتن', ['مفاعلْتن']), foot('مفاعلتن', ['مفاعلْتن']), foot('فعولن', ['فعولُ'])];
    add('الوافر', wf, wf);

    // الكامل: متفاعلن متفاعلن متفاعلن
    var km = [foot('متفاعلن', ['متْفاعلن', 'متفاعلْ']), foot('متفاعلن', ['متْفاعلن', 'متفاعلْ']),
              foot('متفاعلن', ['متْفاعلن', 'متفاعلْ'])];
    add('الكامل', km, km);

    // الهزج: مفاعيلن مفاعيلن
    var hz = [foot('مفاعيلن', ['مفاعلن']), foot('مفاعيلن', ['مفاعلن'])];
    add('الهزج', hz, hz);

    // الرجز: مستفعلن ×3
    var rz = [foot('مستفعلن', ['متفعلن', 'مفعولن', 'مستفعلُ']),
              foot('مستفعلن', ['متفعلن', 'مفعولن', 'مستفعلُ']),
              foot('مستفعلن', ['متفعلن', 'مفعولن', 'مستفعلُ'])];
    add('الرجز', rz, rz);

    // الرمل: فاعلاتن ×3
    var rm = [foot('فاعلاتن', ['فاعلاتُ']), foot('فاعلاتن', ['فاعلاتُ']), foot('فاعلاتن', ['فاعلاتُ'])];
    add('الرمل', rm, rm);

    // السريع: مستفعلن مستفعلن مفعولاتُ
    var sr = [foot('مستفعلن', ['متفعلن']), foot('مستفعلن', ['متفعلن']),
              foot('مفعولاتُ', ['مفعولاتْ'])];
    add('السريع', sr, sr);

    // المنسرح: مستفعلن مفعولاتُ مستفعلن
    var mn = [foot('مستفعلن', ['متفعلن']), foot('مفعولاتُ', ['مفعولاتْ', 'مفعولن']),
              foot('مستفعلن', ['متفعلن'])];
    add('المنسرح', mn, mn);

    // الخفيف: فاعلاتن مستفع لن فاعلاتن
    var kh = [foot('فاعلاتن', ['فاعلاتُ']), foot('مستفعلن', ['متفعلن']), foot('فاعلاتن', ['فاعلاتُ'])];
    add('الخفيف', kh, kh);

    // المضارع: مفاعيلن فاع لاتن
    var mz = [foot('مفاعيلن', ['مفاعلن']), foot('فاع لاتن', ['فاعلاتُ'])];
    add('المضارع', mz, mz);

    // المقتضب: مفعولاتُ مستفعلن
    var mq = [foot('مفعولاتُ', ['مفعولاتْ', 'مفتعلن']), foot('مستفعلن', ['متفعلن'])];
    add('المقتضب', mq, mq);

    // المجتث: مستفعلن فاعلاتن
    var mj = [foot('مستفعلن', ['متفعلن']), foot('فاعلاتن', ['فاعلاتُ'])];
    add('المجتث', mj, mj);

    // المتقارب: فعولن ×4
    var mt = [foot('فعولن', ['فعولُ']), foot('فعولن', ['فعولُ']), foot('فعولن', ['فعولُ']), foot('فعولن', ['فعولُ'])];
    add('المتقارب', mt, mt);

    // المتدارك: فاعلن ×4
    var md2 = [foot('فاعلُن', ['فعِلن']), foot('فاعلُن', ['فعِلن']), foot('فاعلُن', ['فعِلن']), foot('فاعلُن', ['فعِلن'])];
    add('المتدارك', md2, md2);

    return M;
  }
  var METERS = buildMetres();

  /* ---------- matching: does `digits` equal concatenation of slots? ---------- */
  function matchSlots(digits, slots, pos, slotIdx, out) {
    if (slotIdx === slots.length) return pos === digits.length ? out.slice() : null;
    var variants = slots[slotIdx];
    for (var v = 0; v < variants.length; v++) {
      var pat = variants[v];
      if (digits.substr(pos, pat.length) === pat) {
        out.push(pat);
        var r = matchSlots(digits, slots, pos + pat.length, slotIdx + 1, out);
        if (r) return r;
        out.pop();
      }
    }
    return null;
  }

  function allMatches(digits, slots) {
    var results = [];
    (function walk(pos, idx, acc) {
      if (idx === slots.length) { if (pos === digits.length) results.push(acc.slice()); return; }
      var variants = slots[idx];
      for (var v = 0; v < variants.length; v++) {
        var pat = variants[v];
        if (digits.substr(pos, pat.length) === pat) { acc.push(pat); walk(pos + pat.length, idx + 1, acc); acc.pop(); }
      }
    })(0, 0, []);
    return results;
  }

  function levenshtein(a, b) {
    var m = a.length, n = b.length, prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // closest pattern of a metre (any combination) for fuzzy scoring
  function bestDistance(digits, slots) {
    // dynamic programming over slots keeping the min edit distance per position
    var states = [{ pos: 0, cost: 0 }];
    // approximate: greedy full expansion limited
    var best = Infinity;
    (function walk(pos, idx, cost) {
      if (cost >= best) return;
      if (idx === slots.length) {
        best = Math.min(best, cost + (digits.length - pos));
        return;
      }
      var variants = slots[idx];
      for (var v = 0; v < variants.length; v++) {
        var pat = variants[v];
        // allow partial consumption near the end
        for (var take = Math.max(0, pat.length - 2); take <= pat.length + 2; take++) {
          var seg = digits.substr(pos, take);
          var c = levenshtein(seg, pat);
          walk(pos + take, idx + 1, cost + c);
        }
      }
    })(0, 0, 0);
    return best;
  }

  function feetNames(digitsArr) {
    var names = [];
    for (var i = 0; i < digitsArr.length; i++) {
      var d = digitsArr[i], found = null;
      for (var k in FEET) { if (FEET[k] === d) { found = k; break; } }
      names.push(found || d);
    }
    return names;
  }

  /* ---------- variants: صلة هاء الضمير (lengthening a word-final ه) ---------- */
  function digitVariants(text) {
    var out = [];
    var base = toDigits(text);
    out.push({ digits: base.digits, notes: base.notes, applied: [] });

    // positions of a word-final ه preceded by a short vowel
    var positions = [];
    var re = /(\S)/g, m;
    var chars = text.split('');
    for (var i = 0; i < chars.length; i++) {
      if (chars[i] !== 'ه') continue;
      // must be end of word
      var j = i + 1;
      while (j < chars.length && /[\u064B-\u0652\u0670]/.test(chars[j])) j++;
      if (j < chars.length && !/\s/.test(chars[j])) continue;
      // previous letter must carry a short vowel (damma/kasra) and the ه carries one too
      if (!/[\u064E\u064F\u0650]/.test(chars[i + 1] || '')) continue;
      positions.push({ i: i, vowel: chars[i + 1] });
    }
    // build up to 4 variants: each single lengthening, then the first pair
    var combos = [];
    for (var a = 0; a < positions.length; a++) combos.push([a]);
    if (positions.length > 1) combos.push([0, 1]);
    if (positions.length > 2) combos.push([0, 1, 2]);
    combos.forEach(function (combo) {
      var t = text, shift = 0;
      combo.forEach(function (idx) {
        var pos = positions[idx];
        var add = pos.vowel === '\u0650' ? '\u064A' : '\u0648';
        t = t.slice(0, pos.i + 2 + shift) + add + t.slice(pos.i + 2 + shift);
        shift += 1;
      });
      var d = toDigits(t);
      out.push({ digits: d.digits, notes: d.notes, applied: ['صلة هاء الضمير'] });
    });
    return out;
  }

  /* ---------- public: analyze a verse ---------- */
  function splitHemistichs(text) {
    var parts = text.split(/\s*(?:\*|◆|\|\||\u060C\s*\u060C)\s*/);
    if (parts.length === 1) {
      // try splitting on 3+ spaces or a single '*' already handled
      var p2 = text.split(/\s{3,}/);
      if (p2.length === 2) parts = p2;
    }
    return parts.map(function (p) { return p.trim(); }).filter(Boolean);
  }

  function analyze(text) {
    var halves = splitHemistichs(text);
    var sadrText = halves[0] || '';
    var ajuzText = halves[1] || '';

    var sadrVars = digitVariants(sadrText);
    var ajuzVars = ajuzText ? digitVariants(ajuzText) : [{ digits: '', notes: [], applied: [] }];

    var res = {
      sadrText: sadrText,
      ajuzText: ajuzText,
      sadrDigits: sadrVars[0].digits,
      ajuzDigits: ajuzVars[0].digits,
      notes: sadrVars[0].notes.concat(ajuzVars[0].notes),
      exact: [],
      fuzzy: [],
      confidence: 'none'
    };

    var seen = {};
    sadrVars.forEach(function (sv) {
      METERS.forEach(function (m) {
        var sMatch = allMatches(sv.digits, m.sadr);
        if (!sMatch.length) return;
        if (!ajuzText) {
          var key0 = m.name + '|s';
          if (!seen[key0]) { seen[key0] = 1; res.exact.push({ meter: m.name, sadr: sMatch[0], ajuz: null, applied: sv.applied }); }
          return;
        }
        ajuzVars.forEach(function (av) {
          var aMatch = allMatches(av.digits, m.ajuz);
          if (!aMatch.length) return;
          var key = m.name + '|' + sv.applied.join(',') + '|' + av.applied.join(',');
          if (seen[key]) return;
          seen[key] = 1;
          res.exact.push({ meter: m.name, sadr: sMatch[0], ajuz: aMatch[0], applied: sv.applied.concat(av.applied) });
        });
      });
    });

    if (res.exact.length === 1) res.confidence = 'high';
    else if (res.exact.length > 1) {
      // several readings of the same metre are still a confident metre
      var names = {};
      res.exact.forEach(function (e) { names[e.meter] = 1; });
      res.confidence = Object.keys(names).length === 1 ? 'high' : 'ambiguous';
    } else {
      METERS.forEach(function (m) {
        var best = Infinity;
        sadrVars.forEach(function (sv) { best = Math.min(best, bestDistance(sv.digits, m.sadr)); });
        if (ajuzText) {
          ajuzVars.forEach(function (av) { best = Math.min(best, bestDistance(av.digits, m.ajuz)); });
        }
        var len = sadrVars[0].digits.length + (ajuzText ? ajuzVars[0].digits.length : 0);
        res.fuzzy.push({ meter: m.name, distance: best, ratio: 1 - best / Math.max(1, len) });
      });
      res.fuzzy.sort(function (a, b) { return a.distance - b.distance; });
      if (res.fuzzy.length && res.fuzzy[0].ratio >= 0.9) res.confidence = 'medium';
    }
    if (res.exact.length) {
      res.feet = feetNames(res.exact[0].sadr);
      res.feetAjuz = res.exact[0].ajuz ? feetNames(res.exact[0].ajuz) : [];
    }
    return res;
  }

  return {
    analyze: analyze,
    toDigits: toDigits,
    splitHemistichs: splitHemistichs,
    digitVariants: digitVariants,
    METERS: METERS,
    FEET: FEET
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Prosody;
