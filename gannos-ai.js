/* ==== Gannos AI — pemuat robot pintar ====
   Memuat 4 bagian berurutan: tampilan, obrolan, jawaban dasar, dan otak AI.
   Bila gagal dimuat, sistem rapor tetap berjalan tanpa robot. */
(function () {
  'use strict';
  try {
    if (window.__gannosAIMuat) return;
    window.__gannosAIMuat = true;
    function muat(src) {
      return new Promise(function (resolve) {
        try {
          var s = document.createElement('script');
          s.src = src;
          s.async = false;
          s.onload = function () { resolve(true); };
          s.onerror = function () { resolve(false); };
          (document.body || document.head || document.documentElement).appendChild(s);
        } catch (e) { resolve(false); }
      });
    }
    muat('gannos-ai-p1.js?v=1')
      .then(function (ok) { return ok ? muat('gannos-ai-p2.js?v=1') : false; })
      .then(function (ok) { return ok ? muat('gannos-ai-p4.js?v=1') : false; })
      .then(function (ok) { return ok ? muat('gannos-ai-p3.js?v=1') : false; })
      .catch(function () {});
  } catch (e) {}
})();
