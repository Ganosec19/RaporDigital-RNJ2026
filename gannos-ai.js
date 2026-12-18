/* ==== Gannos AI — pemuat robot (berkas data terpisah, terkompresi) ====
   Kode robot lengkap ada di gannos-ai-data1.txt dan gannos-ai-data2.txt (gzip).
   Bila gagal dimuat, sistem rapor tetap berjalan tanpa robot. */
(function () {
  'use strict';
  try {
    if (window.__gannosAIMuat) return;
    window.__gannosAIMuat = true;
    function jalankan(js) { try { (0, eval)(js); } catch (e) {} }
    if (typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return;
    function ambil(url) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error('gagal'); return r.text(); });
    }
    Promise.all([ambil('gannos-ai-data1.txt?v=1'), ambil('gannos-ai-data2.txt?v=1')]).then(function (t) {
      var b64 = (t[0] + t[1]).replace(/[^A-Za-z0-9+/=]/g, '');
      var bin = atob(b64), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var aliran = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(aliran).text();
    }).then(jalankan).catch(function () {});
  } catch (e) {}
})();
