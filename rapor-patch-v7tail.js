/* ===================================================================
   PATCH v7 — tombol "Kosongkan semua data" ikut menghapus di server
   -------------------------------------------------------------------
   Sebelumnya tombol hanya menghapus data di browser. Sesudah halaman
   dimuat ulang, nama siswa diambil lagi dari server, jadi nama tetap
   muncul. Patch ini:
     1. mengganti tombol lama (salin tombol, jadi pendengar lama hilang),
     2. mengirim data kosong ke server untuk cabang + paket ini,
     3. baru sesudah server berhasil dikosongkan, hapus data browser,
     4. muat ulang halaman.
   =================================================================== */
(function () {
  'use strict';

  function cabangAktif() {
    var b = '';
    try { b = String(sessionStorage.getItem('raporBranch') || '').trim().toLowerCase(); } catch (e) {}
    return ['jakarta', 'tangerang', 'cikarang', 'depok', 'pusat'].indexOf(b) >= 0 ? b : '';
  }

  function paketAktif() {
    var p = '';
    try { p = String(new URLSearchParams(location.search).get('paket') || '').trim(); } catch (e) {}
    return p || 'C-IPS';
  }

  function dataKosong() {
    var kosong;
    try { kosong = seedDB(); } catch (e) { kosong = null; }
    if (!kosong || !kosong.school || !Array.isArray(kosong.students)) {
      kosong = { school: {}, students: [], capaianUmum: {} };
    }
    kosong.students = [];
    kosong.capaianUmum = {};
    return kosong;
  }

  function hapusDataBrowser() {
    try {
      Object.keys(localStorage)
        .filter(function (k) { return k.indexOf('raporDigital.') === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  async function kosongkanSemuaDataBaru() {
    var branch = cabangAktif();
    var paket = paketAktif();

    if (!confirm('Kosongkan SEMUA data Paket ' + paket + ' ini?\n\n' +
      'Siswa, nilai, capaian, dan pengaturan sekolah akan dihapus di perangkat ini ' +
      'DAN di server cabang ' + (branch || '-') + '.\n\nTindakan ini tidak bisa dibatalkan.')) return;

    if (!confirm('Yakin? Sebaiknya klik "Unduh cadangan lengkap (.json)" dulu.\n\n' +
      'Sesudah dikosongkan, nama siswa tidak akan muncul lagi.')) return;

    if (!branch) {
      alert('Cabang belum terbaca. Silakan masuk ulang, lalu coba lagi.');
      return;
    }

    var kosong = dataKosong();
    try {
      var r = await fetch('/api/data/' + encodeURIComponent(branch) + '/' + encodeURIComponent(paket), {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ data: kosong })
      });
      if (!r.ok) {
        var d = await r.json().catch(function () { return {}; });
        throw new Error(d.error || ('server menolak, kode ' + r.status));
      }
    } catch (e) {
      alert('Data di server belum bisa dikosongkan: ' + (e && e.message ? e.message : e) +
        '\n\nData TIDAK dihapus. Periksa koneksi, lalu coba lagi.');
      return;
    }

    try { DB = kosong; } catch (e) {}
    hapusDataBrowser();
    location.reload();
  }

  function pasangTombol() {
    var lama = document.querySelector('#btnKosongkan');
    if (!lama || !lama.parentNode) return;
    var baru = lama.cloneNode(true);
    lama.parentNode.replaceChild(baru, lama);
    baru.setAttribute('title', 'Hapus semua data paket ini di perangkat ini dan di server');
    baru.addEventListener('click', kosongkanSemuaDataBaru);
    try { window.kosongkanSemuaData = kosongkanSemuaDataBaru; } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', pasangTombol);
  } else {
    pasangTombol();
  }
})();
