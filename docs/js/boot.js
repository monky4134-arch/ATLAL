/* أطلال website boot: binary assets (fonts, card background, icon) ship as
   .b64 text because the repo push route is UTF-8-only; decode them here.
   Sets window.ATLAL_ASSETS_READY (promise) and window.ATLAL_CARD_BG (data URI),
   which js/app.js awaits/uses when present. No-op concepts in the Android app. */
(function () {
  var FONTS = [
    ['Scheherazade', '400', 'assets/fonts/ScheherazadeNew-Regular.woff2.b64'],
    ['Scheherazade', '700', 'assets/fonts/ScheherazadeNew-Bold.woff2.b64'],
    ['ArefRuqaa', '400', 'assets/fonts/ArefRuqaa-Regular.woff2.b64'],
    ['ArefRuqaa', '700', 'assets/fonts/ArefRuqaa-Bold.woff2.b64'],
    ['NotoKufi', '100 900', 'assets/fonts/NotoKufiArabic.woff2.b64']
  ];
  function fetchB64(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.text();
    }).then(function (t) { return t.replace(/\s+/g, ''); });
  }
  function b64ToBuffer(b64) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  var jobs = FONTS.map(function (f) {
    return fetchB64(f[2]).then(function (b64) {
      var face = new FontFace(f[0], b64ToBuffer(b64), { weight: f[1], display: 'swap' });
      return face.load().then(function (loaded) { document.fonts.add(loaded); });
    }).catch(function () { /* fall back to system serif/sans */ });
  });
  jobs.push(fetchB64('assets/img/card-bg.jpg.b64').then(function (b64) {
    window.ATLAL_CARD_BG = 'data:image/jpeg;base64,' + b64;
  }).catch(function () {}));
  jobs.push(fetchB64('assets/icons/icon-192.png.b64').then(function (b64) {
    var link = document.querySelector('link[rel="icon"]') || document.createElement('link');
    link.rel = 'icon'; link.type = 'image/png';
    link.href = 'data:image/png;base64,' + b64;
    document.head.appendChild(link);
  }).catch(function () {}));
  window.ATLAL_ASSETS_READY = Promise.all(jobs);
})();