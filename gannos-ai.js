/* ==== Gannos AI — pemuat robot (berkas data terpisah, terkompresi) ====
   Kode robot lengkap ada di gannos-ai-data.txt (gzip).
   Bila gagal dimuat, sistem rapor tetap berjalan tanpa robot. */
(function () {
  'use strict';
  try {
    if (window.__gannosAIMuat) return;
    window.__gannosAIMuat = true;
    function jalankan(js) { try { (0, eval)(js); } catch (e) {} }
    if (typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return;
    fetch('gannos-ai-data.txt?v=1').then(function (r) {
      if (!r.ok) throw new Error('gagal');
      return r.arrayBuffer();
    }).then(function (buf) {
      var aliran = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(aliran).text();
    }).then(jalankan).catch(function () {});
  } catch (e) {}
})();
