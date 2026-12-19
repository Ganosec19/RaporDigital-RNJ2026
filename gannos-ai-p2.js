/* Gannos AI pintar — bagian 2: obrolan, jawaban dasar, dan pengaman data */
(function () {
  'use strict';
  try {
    var U = window.GNU;
    if (!U || !U.btn) return;
    var btn = U.btn, panel = U.panel, msgs = U.msgs, form = U.form, input = U.input, closeBtn = U.closeBtn, clearBtn = U.clearBtn, reportBtn = U.reportBtn;
    var nama = '', sudahBuka = false, timers = [], riwayat = [], sibuk = false;
    var KF = 'Faisal Farid (pembuat sistem dan robot ini)';

    function tambah(teks, siapa) {
      var d = document.createElement('div');
      d.className = 'gn-msg ' + (siapa === 'aku' ? 'gn-me' : 'gn-bot');
      d.textContent = teks;
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
      return d;
    }
    function robotBicara(teks, jeda) {
      var t = document.createElement('div');
      t.className = 'gn-typing';
      t.textContent = 'Gannos AI sedang mengetik…';
      msgs.appendChild(t);
      msgs.scrollTop = msgs.scrollHeight;
      btn.classList.add('gn-talking');
      var id = setTimeout(function () {
        timers = timers.filter(function (x) { return x !== id; });
        if (t.parentNode) t.parentNode.removeChild(t);
        tambah(teks, 'bot');
        btn.classList.remove('gn-talking');
      }, typeof jeda === 'number' ? jeda : Math.min(1100, 300 + String(teks).length * 5));
      timers.push(id);
    }
    function hentikanRobotBicara() {
      timers.forEach(function (id) { clearTimeout(id); });
      timers = [];
      var sisa = msgs.querySelectorAll('.gn-typing');
      for (var i = 0; i < sisa.length; i++) if (sisa[i].parentNode) sisa[i].parentNode.removeChild(sisa[i]);
      btn.classList.remove('gn-talking');
    }

    function ringkasData() {
      try {
        if (typeof DB !== 'undefined' && DB && Array.isArray(DB.students)) {
          var j = DB.students.length, sem = 0, kosong = 0, tanpaNama = 0;
          DB.students.forEach(function (s) {
            if (!s || !String(s.nama || '').trim()) tanpaNama++;
            var r = (s && s.records) || {};
            Object.keys(r).forEach(function (k) {
              sem++;
              var n = r[k] && r[k].nilai;
              if (!n || !Object.keys(n).length) kosong++;
            });
          });
          var p = 'Di data yang tersimpan sekarang ada ' + j + ' siswa dan ' + sem + ' semester';
          if (kosong) p += ', ' + kosong + ' semester belum ada nilai';
          if (tanpaNama) p += ', ' + tanpaNama + ' siswa belum punya nama';
          return p + '.';
        }
      } catch (e) {}
      return '';
    }
    function paketSekarang() {
      try { if (typeof PAKET_APP !== 'undefined' && PAKET_APP) return String(PAKET_APP); } catch (e) {}
      return '';
    }
    /* ---------- analisis isian guru: hanya MEMBACA data, tidak mengubah ---------- */
    var KATA_UMUM = ('nomor no siswa siswi rapor raport data nilai yang dan di ke dari ini itu tidak muncul jadi beda berbeda sama dengan untuk pada ada saya aku gak ga nggak kok kenapa mengapa bagaimana gimana cara cek periksa analisis telusuri tolong minta nama kelas semester tahun baris urutan tercetak cetak malah tapi kan ya bu ibu pak atau sudah belum terisi kosong salah benar cocok sesuai seharusnya harusnya harus sih deh nya punya pun semua seluruh isian guru isi apa apakah bisa bisakah mohon coba bantu dong padahal seperti tadi kemarin hari dicek nomornya siswanya nilainya datanya satu dua angka').split(' ');
    function kataUmum(w) { return KATA_UMUM.indexOf(w) >= 0; }
    function teksRapi(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
    function teksKecil(v) { return teksRapi(v).toLowerCase(); }
    function tokenKata(v) {
      var s = teksKecil(v).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      return s ? s.split(' ') : [];
    }
    function angkaPesan(v) {
      var m = String(v || '').match(/\d+/g) || [], hasil = [], ada = {};
      m.forEach(function (x) {
        if (x.length > 3) return;
        var n = parseInt(x, 10);
        if (!n || n < 1 || n > 999 || ada[n]) return;
        ada[n] = 1; hasil.push(n);
      });
      return hasil;
    }
    function daftarSiswaAman() {
      try { if (typeof DB !== 'undefined' && DB && Array.isArray(DB.students)) return DB.students; } catch (e) {}
      return null;
    }
    function jumlahMapelAman() {
      try {
        if (typeof daftarMapel === 'function' && typeof paketAktifApp === 'function') {
          var m = daftarMapel(paketAktifApp());
          if (m && m.length) return m.length;
        }
      } catch (e) {}
      return 0;
    }
    function hitungNilai(rec) {
      var nl = (rec && rec.nilai && typeof rec.nilai === 'object') ? rec.nilai : {}, isi = 0, aneh = [];
      Object.keys(nl).forEach(function (k) {
        var v = nl[k];
        if (v === null || v === undefined || v === '') return;
        isi++;
        var num = Number(v);
        if (isNaN(num) || num < 0 || num > 100) aneh.push(k + '=' + v);
      });
      return { isi: isi, aneh: aneh };
    }
    function namaBaris(s, i) { return teksRapi(s && s.nama) || ('baris ' + (i + 1)); }
    function cariSiswaCocok(teks, daftar) {
      var hasil = [], sudah = {}, kata = tokenKata(teks), angka = angkaPesan(teks);
      function tambah(i, alasan) {
        if (i < 0 || i >= daftar.length || sudah[i]) return;
        sudah[i] = 1; hasil.push({ i: i, alasan: alasan });
      }
      angka.forEach(function (n) {
        if (n >= 1 && n <= daftar.length) tambah(n - 1, 'nomor baris ke-' + n);
        daftar.forEach(function (s, i) { if (s && teksRapi(s.noRapor) === String(n)) tambah(i, 'No Rapor ' + n); });
      });
      kata.forEach(function (t) {
        if (t.length >= 4 && /^\d+$/.test(t)) {
          daftar.forEach(function (s, i) {
            if (!s) return;
            if (teksRapi(s.nisn).replace(/\D/g, '') === t || teksRapi(s.nipd).replace(/\D/g, '') === t) tambah(i, 'NISN/NIPD ' + t);
          });
        }
        if (t.length >= 3 && /^[a-z]+$/.test(t) && !kataUmum(t)) {
          daftar.forEach(function (s, i) {
            if (!s) return;
            var nm = tokenKata(s.nama).join(' ');
            if (nm && (' ' + nm + ' ').indexOf(' ' + t + ' ') >= 0) tambah(i, 'nama "' + t + '"');
          });
        }
      });
      return hasil.slice(0, 6);
    }
    function ringkasSiswaAnalisis(s, i, alasan, daftar, petaNo, jmlMapel) {
      if (!s || typeof s !== 'object') s = {};
      var baris = [], nama = teksRapi(s.nama) || '(tanpa nama)', no = teksRapi(s.noRapor);
      baris.push('- Baris ke-' + (i + 1) + ' (cocok lewat ' + alasan + '): nama "' + nama + '", No Rapor "' + (no || '(kosong)') + '", NIPD ' + (teksRapi(s.nipd) || '(kosong)') + ', NISN ' + (teksRapi(s.nisn) || '(kosong)') + '.');
      if (no && no !== String(i + 1)) baris.push('  Nomor barisnya ' + (i + 1) + ', tetapi No Rapor tercatat ' + no + '. Sampul rapor mencetak isian No Rapor, bukan nomor baris.');
      if (no && petaNo[no] && petaNo[no].length > 1) {
        var lain = petaNo[no].filter(function (x) { return x !== i + 1; }).map(function (x) {
          return 'baris ke-' + x + ' (' + namaBaris(daftar[x - 1], x - 1) + ')';
        });
        baris.push('  No Rapor ' + no + ' juga dipakai oleh ' + lain.join(', ') + '.');
      }
      var kurang = [];
      [['nisn', 'NISN'], ['nipd', 'NIPD'], ['noRapor', 'No Rapor'], ['tempatLahir', 'tempat lahir'], ['tanggalLahir', 'tanggal lahir'], ['alamat', 'alamat'], ['telepon', 'telepon'], ['ayah', 'nama ayah'], ['ibu', 'nama ibu']].forEach(function (x) {
        var v = teksRapi(s[x[0]]);
        if (!v || v === '-') kurang.push(x[1]);
      });
      if (kurang.length) baris.push('  Isian yang masih kosong: ' + kurang.join(', ') + '.');
      var recs = (s.records && typeof s.records === 'object') ? s.records : {};
      var keys = Object.keys(recs).sort();
      if (!keys.length) baris.push('  Belum ada semester atau nilai untuk siswa ini.');
      else {
        keys.slice(0, 6).forEach(function (k) {
          var r = recs[k] || {}, h = hitungNilai(r);
          var kelas = teksRapi(r.kelas) || teksRapi(s.kelas) || teksRapi(s.diterimaKelas) || '(kosong)';
          baris.push('  Semester ' + String(k).replace('|', ' ') + ': ' + h.isi + ' nilai terisi' + (jmlMapel && jmlMapel > h.isi ? ' (' + (jmlMapel - h.isi) + ' nilai kosong)' : '') + ', kelas ' + kelas + (h.aneh.length ? ', nilai tidak wajar: ' + h.aneh.join(', ') : '') + '.');
        });
        if (keys.length > 6) baris.push('  Total ' + keys.length + ' semester tercatat.');
      }
      return baris.join('\n');
    }
    function analisisData(teks) {
      var daftar = daftarSiswaAman();
      if (!daftar) return '';
      var n = daftar.length;
      if (!n) return 'Belum ada data siswa di halaman ini (0 siswa).';
      var jmlMapel = jumlahMapelAman(), out = [];
      var totalSem = 0, semKosong = 0, nilaiIsi = 0;
      var petaNo = {}, petaId = {}, petaNisn = {}, petaNipd = {}, petaNama = {};
      var tanpaNama = [], tanpaNo = [], tanpaId = [], bedaNo = [], nilaiAneh = [], tahunBeda = [], idKembar = [];
      daftar.forEach(function (s, i) {
        if (!s || typeof s !== 'object') s = {};
        var nama = teksRapi(s.nama), nmK = tokenKata(nama).join(' ');
        if (!nama) tanpaNama.push(i + 1);
        if (teksRapi(s.id)) (petaId[teksRapi(s.id)] = petaId[teksRapi(s.id)] || []).push(i + 1); else tanpaId.push(i + 1);
        var no = teksRapi(s.noRapor);
        if (no) { (petaNo[no] = petaNo[no] || []).push(i + 1); if (no !== String(i + 1)) bedaNo.push(i); }
        else tanpaNo.push(i + 1);
        var nisn = teksRapi(s.nisn).replace(/\D/g, ''); if (nisn) (petaNisn[nisn] = petaNisn[nisn] || []).push(i + 1);
        var nipd = teksRapi(s.nipd); if (nipd) (petaNipd[nipd] = petaNipd[nipd] || []).push(i + 1);
        if (nmK) (petaNama[nmK] = petaNama[nmK] || []).push(i + 1);
        var recs = (s.records && typeof s.records === 'object') ? s.records : {};
        Object.keys(recs).forEach(function (k) {
          totalSem++;
          var r = recs[k] || {}, h = hitungNilai(r);
          nilaiIsi += h.isi;
          if (!h.isi) semKosong++;
          if (h.aneh.length) nilaiAneh.push(namaBaris(s, i) + ' ' + String(k).replace('|', ' ') + ': ' + h.aneh.join(', '));
          var bag = String(k).split('|'), th = teksRapi(bag[0]), sm = teksRapi(bag[1]);
          if ((th && teksRapi(r.tahun) && teksRapi(r.tahun) !== th) || (sm && teksRapi(r.semester) && teksRapi(r.semester) !== sm)) tahunBeda.push(namaBaris(s, i) + ' ' + String(k).replace('|', ' '));
        });
      });
      out.push('Ringkasan: ' + n + ' siswa, ' + totalSem + ' semester tercatat, ' + nilaiIsi + ' nilai terisi' + (semKosong ? ', ' + semKosong + ' semester belum ada nilai' : '') + '.');
      Object.keys(petaNo).forEach(function (no) {
        if (petaNo[no].length > 1) out.push('No Rapor kembar: No Rapor ' + no + ' dipakai ' + petaNo[no].map(function (x) { return 'baris ke-' + x + ' (' + namaBaris(daftar[x - 1], x - 1) + ')'; }).join(' dan ') + '.');
      });
      if (bedaNo.length) out.push('No Rapor berbeda dari nomor baris: ' + bedaNo.length + ' siswa. Contoh: ' + bedaNo.slice(0, 6).map(function (i) { return 'baris ke-' + (i + 1) + ' (' + namaBaris(daftar[i], i) + ') No Rapor ' + teksRapi(daftar[i].noRapor); }).join('; ') + (bedaNo.length > 6 ? '; dst.' : '.'));
      if (tanpaNo.length) out.push('No Rapor kosong: ' + tanpaNo.length + ' siswa (baris ke-' + tanpaNo.slice(0, 8).join(', ') + (tanpaNo.length > 8 ? ', dst.' : '') + ').');
      if (tanpaNama.length) out.push('Nama siswa kosong: ' + tanpaNama.length + ' (baris ke-' + tanpaNama.slice(0, 8).join(', ') + ').');
      Object.keys(petaNama).forEach(function (nm) { if (petaNama[nm].length > 1) out.push('Nama sama: "' + nm + '" dipakai baris ke-' + petaNama[nm].join(' dan ') + ' (No Rapor ' + petaNama[nm].map(function (x) { return teksRapi(daftar[x - 1].noRapor) || '(kosong)'; }).join(', ') + ').'); });
      Object.keys(petaNisn).forEach(function (x) { if (petaNisn[x].length > 1) out.push('NISN kembar: ' + x + ' dipakai baris ke-' + petaNisn[x].join(', ') + '.'); });
      Object.keys(petaNipd).forEach(function (x) { if (petaNipd[x].length > 1) out.push('NIPD kembar: ' + x + ' dipakai baris ke-' + petaNipd[x].join(', ') + '.'); });
      Object.keys(petaId).forEach(function (x) { if (petaId[x].length > 1) idKembar.push(x); });
      if (idKembar.length) out.push('ID siswa kembar: ' + idKembar.length + ' (perlu diperbaiki admin).');
      if (tanpaId.length) out.push('Siswa tanpa ID: ' + tanpaId.length + '.');
      if (nilaiAneh.length) out.push('Nilai di luar 0-100 atau bukan angka: ' + nilaiAneh.slice(0, 4).join('; ') + (nilaiAneh.length > 4 ? '; dst.' : '.'));
      if (tahunBeda.length) out.push('Tahun/semester di catatan tidak sama dengan kunci semester: ' + tahunBeda.slice(0, 4).join('; ') + (tahunBeda.length > 4 ? '; dst.' : '.'));
      try {
        if (typeof DB !== 'undefined' && DB && DB.school) {
          var sc = DB.school, kosongS = [];
          [['namaSekolah', 'nama sekolah'], ['npsn', 'NPSN'], ['alamat', 'alamat sekolah'], ['kepalaSekolah', 'kepala sekolah'], ['nipKepala', 'NIP kepala sekolah'], ['waliKelas', 'wali kelas'], ['nipWali', 'NIP wali kelas']].forEach(function (x) {
            var v = teksRapi(sc[x[0]]);
            if (!v || v === '-' || /contoh|placeholder/i.test(v) || /^nama (kepala|wali)/i.test(v) || /^p?0{4,}$/i.test(v) || /xxxx/i.test(v)) kosongS.push(x[1]);
          });
          if (kosongS.length) out.push('Identitas sekolah yang masih kosong atau masih contoh: ' + kosongS.join(', ') + '.');
        }
      } catch (e) {}
      var cocok = cariSiswaCocok(teks || '', daftar);
      if (cocok.length) {
        out.push('');
        out.push('Siswa yang cocok dengan pesan guru:');
        cocok.forEach(function (c) { out.push(ringkasSiswaAnalisis(daftar[c.i] || {}, c.i, c.alasan, daftar, petaNo, jmlMapel)); });
      }
      var hasil = out.join('\n');
      if (hasil.length > 3400) hasil = hasil.slice(0, 3400) + '\n... (dipotong)';
      return hasil;
    }
    function faktaHalaman(teks) {
      var f = [];
      try { var info = ringkasData(); if (info) f.push('Data di halaman ini: ' + info); } catch (e) {}
      var pak = paketSekarang(); if (pak) f.push('Paket yang sedang dibuka: ' + pak);
      try { f.push('Internet: ' + (navigator.onLine ? 'terhubung' : 'terputus')); } catch (e) {}
      if (nama) f.push('Nama guru: ' + nama + '.');
      try {
        var ana = analisisData(teks);
        if (ana) f.push('HASIL ANALISIS DATA (dibaca langsung dari data yang tersimpan di halaman ini; jangan mengarang di luar ini):\n' + ana);
      } catch (e) {}
      return f.join('\n');
    }

    function catat(t, j) { riwayat.push({ t: t, j: j }); if (riwayat.length > 8) riwayat.shift(); }

    /* ---------- ringkasan keluhan untuk dilaporkan ke Faisal ---------- */
    function potongTeks(v, n) {
      var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      return s.length > n ? s.slice(0, n - 1) + '…' : s;
    }
    function buatRingkasanKeluhan() {
      var baris = [], waktu = '';
      try { waktu = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); }
      catch (e) { try { waktu = new Date().toLocaleString(); } catch (e2) {} }
      baris.push('LAPORAN KELUHAN — GANNOS AI');
      if (waktu) baris.push('Waktu: ' + waktu);
      baris.push('Guru: ' + (nama || '(belum menyebut nama)'));
      var pak = paketSekarang(); if (pak) baris.push('Paket: ' + pak);
      var info = ringkasData(); if (info) baris.push('Data: ' + info);
      try {
        var ana = analisisData('');
        if (ana) {
          var temuan = ana.split('\n').filter(function (x) { return x && x.indexOf('Siswa yang cocok') !== 0; });
          var ringkas = temuan.slice(0, 6).join('\n');
          if (ringkas.length > 900) ringkas = ringkas.slice(0, 900) + '…';
          if (ringkas) baris.push('Temuan pemeriksaan data:\n' + ringkas);
        }
      } catch (e) {}
      if (riwayat.length) {
        baris.push('Keluhan / percakapan terakhir:');
        riwayat.slice(-4).forEach(function (h) {
          baris.push('Guru: ' + potongTeks(h.t, 260));
          baris.push('Gannos: ' + potongTeks(h.j, 220));
        });
      } else {
        baris.push('Keluhan: (belum ada percakapan yang tercatat)');
      }
      baris.push('Catatan: ringkasan ini dibuat otomatis oleh robot. Perbaikan data atau sistem dilakukan oleh Faisal Farid.');
      return baris.join('\n');
    }
    function laporKeluhan() {
      if (!riwayat.length) {
        tambah('Belum ada keluhan yang bisa dirangkum. Ceritakan dulu masalahnya di obrolan ini, lalu tekan tombol "Ringkas keluhan untuk Faisal" lagi.', 'bot');
        return;
      }
      var teks = buatRingkasanKeluhan();
      tambah(teks, 'bot');
      var pesanSiap = 'Ringkasan di atas siap disalin. Kirim ke Faisal Farid lewat WhatsApp atau pesan.';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(teks).then(function () {
            tambah('Ringkasan sudah disalin. Tempel dan kirim ke Faisal Farid.', 'bot');
          }, function () { tambah(pesanSiap, 'bot'); });
        } else { tambah(pesanSiap, 'bot'); }
      } catch (e) { tambah(pesanSiap, 'bot'); }
    }

    function bukaPanel() {
      panel.hidden = false;
      try { input.focus(); } catch (e) {}
      if (!sudahBuka) {
        sudahBuka = true;
        var kontak = '';
        try { kontak = String(window.GN_KONTAK_FAISAL || '').trim(); } catch (e) {}
        robotBicara('Halo! 👋 Aku Gannos AI. Nama kamu siapa? Ceritakan keluhan atau pertanyaanmu soal rapor.' +
          (kontak ? ' Kalau perlu menghubungi Faisal Farid (pembuat sistem ini), WhatsApp: ' + kontak + '.' : ''), 500);
      }
    }
    function tutupPanel() { panel.hidden = true; }
    function hapusChat() {
      var yakin = true;
      try { yakin = window.confirm('Hapus semua isi obrolan dengan Gannos AI?'); } catch (e) {}
      if (!yakin) return;
      hentikanRobotBicara();
      msgs.innerHTML = '';
      riwayat = [];
      sibuk = false;
      nama = '';
      sudahBuka = false;
      input.value = '';
      bukaPanel();
    }

    /* posisi robot bisa digeser dan diingat */
    var POS_KEY = 'gannos-ai-pos-v1';
    function simpanPosisi(x, y) { try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y) })); } catch (e) {} }
    function batasPosisi(x, y) {
      var w = btn.offsetWidth || 74, h = btn.offsetHeight || 74, m = 4;
      return { x: Math.min(Math.max(x, m), Math.max(m, (window.innerWidth || 360) - w - m)), y: Math.min(Math.max(y, m), Math.max(m, (window.innerHeight || 640) - h - m)) };
    }
    function pasangPosisi(x, y) {
      var p = batasPosisi(x, y);
      btn.style.left = p.x + 'px'; btn.style.top = p.y + 'px'; btn.style.right = 'auto'; btn.style.bottom = 'auto';
    }
    try {
      var sp = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (sp && typeof sp.x === 'number' && typeof sp.y === 'number') pasangPosisi(sp.x, sp.y);
    } catch (e) {}
    window.addEventListener('resize', function () {
      if (btn.style.left && btn.style.left !== 'auto') pasangPosisi(parseFloat(btn.style.left) || 0, parseFloat(btn.style.top) || 0);
    });
    var drag = null, baruGeser = false;
    btn.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      var r = btn.getBoundingClientRect();
      drag = { id: e.pointerId, ox: e.clientX - r.left, oy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, gerak: false };
      baruGeser = false;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
    });
    btn.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.gerak && Math.abs(e.clientX - drag.sx) < 6 && Math.abs(e.clientY - drag.sy) < 6) return;
      if (!drag.gerak) { drag.gerak = true; btn.classList.add('gn-drag'); }
      if (e.cancelable) e.preventDefault();
      pasangPosisi(e.clientX - drag.ox, e.clientY - drag.oy);
    });
    function selesaiGeser(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null; btn.classList.remove('gn-drag');
      try { btn.releasePointerCapture(e.pointerId); } catch (err) {}
      if (d.gerak) { baruGeser = true; var r = btn.getBoundingClientRect(); simpanPosisi(r.left, r.top); }
    }
    btn.addEventListener('pointerup', selesaiGeser);
    btn.addEventListener('pointercancel', selesaiGeser);
    btn.addEventListener('click', function () {
      if (baruGeser) { baruGeser = false; return; }
      if (panel.hidden) bukaPanel(); else tutupPanel();
    });
    closeBtn.addEventListener('click', tutupPanel);
    clearBtn.addEventListener('click', hapusChat);
    if (reportBtn) reportBtn.addEventListener('click', laporKeluhan);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) tutupPanel(); });
    ['dragover', 'drop'].forEach(function (ev) { panel.addEventListener(ev, function (e) { e.preventDefault(); }); });
    input.addEventListener('paste', function (e) {
      try {
        var items = (e.clipboardData && e.clipboardData.items) || [];
        for (var i = 0; i < items.length; i++) if (items[i] && items[i].kind === 'file') e.preventDefault();
      } catch (err) {}
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var teks = String(input.value || '').trim();
      if (!teks || sibuk) return;
      tambah(teks, 'aku');
      input.value = '';
      var n = window.GN_NORMAL ? window.GN_NORMAL(teks) : String(teks || "").toLowerCase();
      if (/\b(hapus|bersihkan|kosongkan|reset|clear|mulai ulang)\b/.test(n) && /\b(chat|obrolan|percakapan|riwayat|pesan)\b/.test(n)) {
        robotBicara('Kalau mau menghapus obrolan, tekan tombol "Hapus chat" di bagian atas jendela obrolan ini ya.');
        return;
      }
      var lokal = function () { var b; try { b = window.GN_JAWAB ? window.GN_JAWAB(teks) : "Maaf, aku belum bisa menjawab."; } catch (err) { b = 'Maaf, aku sedang gangguan kecil. Silakan hubungi ' + KF + '.'; } robotBicara(b); catat(teks, b); };
      var AI = window.GN_AI;
      if (!AI || !AI.aktif()) { lokal(); return; }
      sibuk = true;
      var t = document.createElement('div');
      t.className = 'gn-typing';
      t.textContent = 'Gannos AI sedang berpikir…';
      msgs.appendChild(t);
      msgs.scrollTop = msgs.scrollHeight;
      btn.classList.add('gn-talking');
      var selesai = function () { if (t.parentNode) t.parentNode.removeChild(t); btn.classList.remove('gn-talking'); sibuk = false; };
      AI.tanya(teks, { nama: nama, riwayat: riwayat, fakta: faktaHalaman(teks) }).then(function (hasil) {
        selesai();
        tambah(hasil, 'bot');
        catat(teks, hasil);
      }).catch(function (err) {
        selesai();
        var pesanErr = String((err && err.message) || err || '');
        if (pesanErr === 'batas-habis') {
          var p = 'Maaf, batas pemakaian otak AI (Google) untuk saat ini sudah habis. Robot tetap bisa jawab pertanyaan dasar. Coba lagi nanti, atau hubungi ' + KF + '.';
          tambah(p, 'bot');
          catat(teks, p);
        } else {
          lokal();
        }
      });
    });

    window.GN_INFO = { ringkas: ringkasData, paket: paketSekarang, analisis: analisisData };
    window.GN_ANALISIS = analisisData;
    window.GN_NAMA = function () { return nama; };
    window.GN_SET_NAMA = function (v) { nama = v; };
  } catch (e) {}
})();
