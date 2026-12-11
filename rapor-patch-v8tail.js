/* ===================================================================
   PATCH v8 — keterangan saat belum ada siswa
   -------------------------------------------------------------------
   Kotak "Semester siswa ini" (#recPick) hanya diisi kalau ada siswa
   yang sedang dibuka. Saat daftar siswa kosong, kotak itu tinggal
   kosong tanpa tulisan, jadi terlihat seperti bagian yang hilang.
   Patch ini menaruh keterangan singkat di kotak itu.
   =================================================================== */
(function () {
  'use strict';

  function pesanBelumAdaSiswa() {
    var box = document.getElementById('recPick');
    if (!box) return;

    var adaSiswa = true;
    try { adaSiswa = Array.isArray(DB.students) && DB.students.length > 0; } catch (e) {}
    if (adaSiswa) return;
    if (box.querySelector('.v8-pesan-siswa')) return;

    box.innerHTML = '<div class="empty v8-pesan-siswa">Belum ada siswa untuk dibuka. ' +
      'Tambah siswa di menu <b>2 Data Siswa</b>, atau unggah Excel di menu ' +
      '<b>4 Nilai — Otomatis Excel</b>. Daftar semester muncul setelah ada siswa.</div>';
  }

  function mulai() {
    pesanBelumAdaSiswa();
    var box = document.getElementById('recPick');
    if (box && window.MutationObserver) {
      new MutationObserver(function () { setTimeout(pesanBelumAdaSiswa, 0); })
        .observe(box, { childList: true, subtree: true });
    }
    setTimeout(pesanBelumAdaSiswa, 400);
    setTimeout(pesanBelumAdaSiswa, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mulai);
  } else {
    mulai();
  }
})();
