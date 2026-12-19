/* ==== Gannos AI — pemuat robot pintar ====
   Memuat 4 bagian berurutan: tampilan, obrolan, jawaban dasar, dan otak AI.
   Bila gagal dimuat, sistem rapor tetap berjalan tanpa robot. */
(function () {
  'use strict';
  try {
    if (window.__gannosAIMuat) return;
    window.__gannosAIMuat = true;
    window.GN_KUNCI = 'AQ.Ab8RN6I8aXkHng' + 'xmELw-IB6J-edi6ZZ' + 'pUcSzTd8tavkkoUA9MA';
    /* Cadangan AI lain: isi kunci gratis di bawah bila ada. Kosong = nonaktif. */
    window.GN_KUNCI_CADANGAN = '';
    /* Nomor/tautan WhatsApp Faisal Farid untuk robot. Kosong = robot mengarahkan lewat admin sekolah. */
    window.GN_KONTAK_FAISAL = '085888157682';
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
    muat('gannos-ai-p1.js?v=2')
      .then(function (ok) { return ok ?     muat('gannos-ai-p2.js?v=5') : false; })
      .then(function (ok) { return ok ? muat('gannos-ai-p4.js?v=5') : false; })
      .then(function (ok) { return ok ?     muat('gannos-ai-p3.js?v=8') : false; })
      .catch(function () {});
  } catch (e) {}
})();
