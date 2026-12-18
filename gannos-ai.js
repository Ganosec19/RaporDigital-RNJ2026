/* ==== Gannos AI — pemuat robot (berkas data terpisah, terkompresi) ====
   Kode robot lengkap ada di gannos-ai-data.txt (gzip + base64).
   Bila gagal dimuat, sistem rapor tetap berjalan tanpa robot. */
(function () {
  'use strict';
  try {
    if (window.__gannosAIMuat) return;
    window.__gannosAIMuat = true;
    function jalankan(js) { try { (0, eval)(js); } catch (e) {} }
    function keByte(b64) {
      var bin = atob(String(b64 || '').replace(/\s+/g, ''));
      var u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      return u;
    }
    if (typeof fetch !== 'function' || typeof DecompressionStream !== 'function') return;
    fetch('gannos-ai-data.txt?v=1').then(function (r) {
      if (!r.ok) throw new Error('gagal');
      return r.text();
    }).then(function (b64) {
      var aliran = new Blob([keByte(b64)]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(aliran).text();
    }).then(jalankan).catch(function () {});
  } catch (e) {}
})();
