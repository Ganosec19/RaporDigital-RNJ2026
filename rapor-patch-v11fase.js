/* Tombol "Simpan tanggal ini ke semua siswa" di menu 3 (Nilai — Ketik Manual).
   Menyalin isian "Tempat & tanggal rapor" ke semua siswa untuk semester yang
   sedang dibuka. Nilai, capaian, dan data lain tidak disentuh. */
(function () {
  'use strict';
  if (window.__tglSemua) return;
  window.__tglSemua = 1;

  function info() {
    var el = document.getElementById('tglSemuaInfo');
    if (!el) return;
    try {
      var s = activeSiswa();
      if (!s || !s.aktif) { el.textContent = ''; return; }
      var k = s.aktif;
      var ada = (DB.students || []).filter(function (x) { return x.records && x.records[k]; }).length;
      var lain = (DB.students || []).length - ada;
      var p = String(k).split('|');
      el.textContent = 'Semester ' + p[0] + ' — ' + p[1] + ': ' + ada + ' siswa' +
        (lain > 0 ? ' (' + lain + ' siswa lain belum punya semester ini)' : '');
    } catch (e) { el.textContent = ''; }
  }

  function pasang() {
    try {
      if (!document.getElementById('btnTglSemua')) {
        var rf = document.getElementById('recForm');
        if (rf && rf.parentNode) {
          var row = document.createElement('div');
          row.className = 'row';
          row.style.cssText = 'margin-top:8px;flex-wrap:wrap;align-items:center';
          row.innerHTML = '<button class="btn btn-sm" id="btnTglSemua" type="button">Simpan tanggal ini ke semua siswa</button>' +
            '<span class="hint" id="tglSemuaInfo" style="margin:0"></span>';
          rf.parentNode.insertBefore(row, rf.nextSibling);
          var h = document.createElement('div');
          h.className = 'hint';
          h.style.cssText = 'margin:4px 0 0';
          h.textContent = 'Tombol di atas menyalin isian Tempat & tanggal rapor semester yang sedang dibuka ke semua siswa yang punya semester itu. Nilai, capaian, dan data lain tidak diubah. Tiap siswa tetap dicetak di rapor masing-masing.';
          row.parentNode.insertBefore(h, row.nextSibling);
        }
      }
      info();
    } catch (e) {}
  }

  function terapkan() {
    try {
      var s = activeSiswa && activeSiswa();
      if (!s) { toast('Belum ada siswa.', 'err'); return; }
      var k = s.aktif;
      var rec = s.records && s.records[k];
      if (!rec) { toast('Buka dulu satu semester di Langkah 1.', 'err'); return; }
      var inp = document.querySelector('[data-rec="ttdTeks"]');
      var teks = String(inp ? inp.value : (rec.ttdTeks || '')).trim();
      if (!teks) {
        toast('Isi dulu kolom Tempat & tanggal rapor, lalu klik tombol ini.', 'err');
        return;
      }
      rec.ttdTeks = teks;
      var p = String(k).split('|');
      var daftar = (DB.students || []).filter(function (x) { return x.records && x.records[k]; });
      if (!daftar.length) { toast('Belum ada siswa dengan semester ' + p[0] + ' — ' + p[1] + '.', 'err'); return; }
      var lain = (DB.students || []).length - daftar.length;
      var pesan = 'Simpan tanggal "' + teks + '" untuk semester ' + p[0] + ' — ' + p[1] + ' ke ' + daftar.length + ' siswa sekaligus?' +
        (lain > 0 ? '\n\n' + lain + ' siswa lain belum punya semester ini dan dilewati.' : '') +
        '\n\nNilai, capaian, dan data lain tidak diubah. Tiap siswa tetap dicetak di rapor masing-masing.';
      if (!confirm(pesan)) return;
      daftar.forEach(function (x) { x.records[k].ttdTeks = teks; });
      save();
      try { renderTanggalCetak(); } catch (e) {}
      try { renderRecPick(); } catch (e) {}
      try { syncPreviewSelects(); } catch (e) {}
      try { renderPreview(); } catch (e) {}
      try { info(); } catch (e) {}
      toast('Tanggal disimpan ke ' + daftar.length + ' siswa untuk semester ' + p[0] + ' — ' + p[1] + '.', 'ok');
    } catch (e) {
      try { toast('Gagal menyimpan tanggal ke semua siswa.', 'err'); } catch (x) {}
    }
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('#btnTglSemua') : null;
    if (b) terapkan();
  });
  document.addEventListener('change', function (ev) {
    if (ev.target && (ev.target.id === 'previewRecord' || ev.target.id === 'previewStudent')) setTimeout(info, 200);
  });

  function mulai() {
    pasang();
    try {
      var pk = document.getElementById('recPick');
      if (pk && !pk.__tglAmat) {
        pk.__tglAmat = 1;
        new MutationObserver(function () { setTimeout(info, 60); }).observe(pk, { childList: true, subtree: true });
      }
    } catch (e) {}
    setTimeout(info, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai);
  else mulai();
})();
