/* ==== PATCH v9 (dimuat SETELAH v8)
   1. Kotak "Tahun Pelajaran" di kartu Draft Excel. Tahun yang ditulis di
      situ dipakai untuk semua baris tahun di draf yang diunduh, dan nama
      berkasnya.
   2. Setelah Excel diunggah, aplikasi langsung pindah ke tahun pelajaran
      dari berkas itu (Data Siswa, semester aktif, dan Raport Pratinjau).
   3. Keterangan ekstrakurikuler: satu kalimat untuk SEMUA siswa pada satu
      semester (tahun + Ganjil/Genap). Isi sekali, semua siswa sama.
   4. Daftar hadir (izin, sakit, alpa): pilih kelas + tahun + semester.
      Siswa yang belum punya catatan semester itu tetap tampil dan ikut
      tersimpan.
   Tidak mengubah berkas live lain. ==== */
(function () {
  'use strict';
  window.__v9 = 1;

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function thRapi(v) {
    try { return rapikanTahun(v) || ''; } catch (e) { return ''; }
  }
  function semRapi(v) { return /genap/i.test(String(v || '')) ? 'Genap' : 'Ganjil'; }

  /* Tahun yang paling masuk akal: semester aktif, lalu tahun terbaru di data. */
  function tahunDefault() {
    try {
      var r = typeof activeRec === 'function' ? activeRec() : null;
      var t = thRapi(r && r.tahun);
      if (t) return t;
    } catch (e) {}
    var daftar = [];
    (DB.students || []).forEach(function (s) {
      Object.keys(s.records || {}).forEach(function (k) {
        var t = thRapi(String(k).split('|')[0]);
        if (t) daftar.push(t);
      });
    });
    daftar.sort();
    return daftar.length ? daftar[daftar.length - 1] : '2025/2026';
  }

  /* ---------------- 1. Kotak Tahun Pelajaran di kartu Draft Excel ---------------- */
  function pasangKotakTahunDraf() {
    if (document.getElementById('draftTahun')) return true;
    var sel = document.getElementById('draftSemester');
    if (!sel) return false;
    var row = sel.closest ? sel.closest('.row') : sel.parentNode.parentNode;
    var wrap = document.createElement('div');
    wrap.className = 'field';
    wrap.style.margin = '0 0 0 0';
    wrap.style.maxWidth = '190px';
    wrap.innerHTML = '<label>Tahun Pelajaran draf</label>' +
      '<input id="draftTahun" placeholder="2025/2026" autocomplete="off" spellcheck="false">' +
      '<div class="hint" style="margin:4px 0 0">Tahun ini dipakai di semua tab draf Excel.</div>';
    if (row && row.insertBefore) row.insertBefore(wrap, row.firstChild);
    var inp = document.getElementById('draftTahun');
    var simpan = '';
    try { simpan = localStorage.getItem('raporDraftTahun') || ''; } catch (e) {}
    inp.value = thRapi(simpan) || tahunDefault();
    inp.addEventListener('change', function () {
      var t = thRapi(inp.value);
      if (!t) return;
      inp.value = t;
      try { localStorage.setItem('raporDraftTahun', t); } catch (e) {}
    });
    return true;
  }
  if (!pasangKotakTahunDraf()) {
    var cekAwal = setInterval(function () { if (pasangKotakTahunDraf()) clearInterval(cekAwal); }, 300);
    setTimeout(function () { clearInterval(cekAwal); }, 20000);
  }

  /* ---------------- 2. Unduh: pakai tahun dari kotak ---------------- */
  var unduhLamaV9 = window.unduhDraft;
  window.unduhDraft = function () {
    pasangKotakTahunDraf();
    var inp = document.getElementById('draftTahun');
    var t = thRapi(inp && inp.value);
    if (!t) {
      if (typeof toast === 'function') toast('Isi Tahun Pelajaran dulu, contoh 2025/2026.', 'err');
      if (inp) { inp.focus(); inp.select && inp.select(); }
      return;
    }
    var asli = window.tahunSekarang;
    window.tahunSekarang = function () { return t; };
    try {
      if (typeof unduhLamaV9 === 'function') return unduhLamaV9();
    } finally {
      window.tahunSekarang = asli;
      try { localStorage.setItem('raporDraftTahun', t); } catch (e) {}
    }
  };

  /* ---------------- 3. Unggah: tahun dari berkas langsung dipakai ---------------- */
  function tahunDariBerkas(buf) {
    try {
      var wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      var namaSheet = (wb.SheetNames || []).slice().sort(function (a, b) {
        /* Baris tahun di tab nilai lebih diutamakan: itu yang dipakai saat unggah. */
        var urut = function (n) {
          if (/nilai\s*6|nilai semua/i.test(n)) return 0;
          if (/daftar nilai/i.test(n)) return 1;
          if (/siswa|capaian/i.test(n)) return 2;
          return 3;
        };
        return urut(a) - urut(b);
      });
      for (var s = 0; s < namaSheet.length; s++) {
        var rows = XLSX.utils.sheet_to_json(wb.Sheets[namaSheet[s]], { header: 1, raw: false, defval: '' });
        for (var r = 0; r < Math.min(rows.length, 8); r++) {
          var row = rows[r] || [];
          for (var i = 0; i < row.length - 1; i++) {
            var label = norm(row[i]);
            if (/^tahunawal(draf)?$/.test(label) || /^tahunpelajaran$/.test(label)) {
              var m = String(row[i + 1] == null ? '' : row[i + 1]).match(/(\d{4})\s*\/\s*(\d{4})/);
              if (m) return m[1] + '/' + m[2];
            }
          }
        }
      }
    } catch (e) {}
    return '';
  }

  function pakaiTahunBaru(th) {
    if (!th) return;
    try { localStorage.setItem('raporDraftTahun', th); } catch (e) {}
    var inp = document.getElementById('draftTahun');
    if (inp) inp.value = th;
    var inpEks = document.getElementById('ekskulUmumTahun');
    if (inpEks) inpEks.value = th;
    var inpAbs = document.getElementById('absensiTahun');
    if (inpAbs) inpAbs.value = th;
    var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
    if (s) {
      var cocok = Object.keys(s.records || {}).filter(function (k) {
        return thRapi(String(k).split('|')[0]) === th;
      });
      if (cocok.length) {
        cocok.sort(function (a, b) { return urutKunciSemester(a, b); });
        s.aktif = cocok[cocok.length - 1];
        try { ui.previewSemua = false; } catch (e) {}
      }
    }
    save();
    if (typeof renderAll === 'function') renderAll();
    else if (typeof renderRecForm === 'function') renderRecForm();
    try { renderEkskulUmum(); renderAbsensiGrid(); } catch (e) {}
  }

  var imporLamaV9 = window.imporWorkbook;
  if (typeof imporLamaV9 === 'function') {
    window.imporWorkbook = function (buf) {
      var th = tahunDariBerkas(buf);
      var hasil = imporLamaV9(buf);
      try { pakaiTahunBaru(th); } catch (e) {}
      return hasil;
    };
  }

  /* ---------------- 4. Keterangan ekstrakurikuler per semester ---------------- */
  function kunciEkskul(th, sem) { return (thRapi(th) || '') + '|' + semRapi(sem); }

  function grupEkskul(th, sem) {
    var grup = (DB.ekskulUmum || {})[kunciEkskul(th, sem)];
    return grup && typeof grup === 'object' ? grup : {};
  }

  window.keteranganEkskul = function (e, rec) {
    var id = ekskulId(e && e.nama);
    var grup = grupEkskul(rec && rec.tahun, rec && rec.semester);
    var umum = (id && grup[id]) || '';
    if (!umum && id && DB.ekskulUmum && DB.ekskulUmum._semua) umum = DB.ekskulUmum._semua[id] || '';
    var sendiri = String((e && e.keterangan) || '').trim();
    if (sendiri) return sendiri;
    if (umum) return umum;
    return keteranganEkskulBawaan(e && e.predikat);
  };

  window.ekskulUmumUntukBelumAda = function (nama) {
    var id = ekskulId(nama);
    if (!id) return '';
    var th = tahunEkskul();
    var grup = grupEkskul(th, semEkskul());
    if (grup[id]) return grup[id];
    if (DB.ekskulUmum && DB.ekskulUmum._semua && DB.ekskulUmum._semua[id]) return DB.ekskulUmum._semua[id];
    return '';
  };

  window.tulisKeteranganEkskulBersama = function (rec, nama, teks) {
    var id = ekskulId(nama);
    if (!id) return;
    var th = thRapi(rec && rec.tahun) || tahunDefault();
    var kunci = kunciEkskul(th, rec && rec.semester);
    if (!DB.ekskulUmum || typeof DB.ekskulUmum !== 'object') DB.ekskulUmum = {};
    var grup = DB.ekskulUmum[kunci];
    if (!grup || typeof grup !== 'object') grup = DB.ekskulUmum[kunci] = {};
    var bersih = String(teks || '').trim();
    if (bersih) grup[id] = bersih;
    else delete grup[id];
    if (!Object.keys(grup).length) delete DB.ekskulUmum[kunci];
    /* kalimat lama yang masih tersimpan global ikut dibersihkan */
    if (DB.ekskulUmum._semua && id in DB.ekskulUmum._semua) {
      if (bersih) DB.ekskulUmum._semua[id] = bersih;
      else delete DB.ekskulUmum._semua[id];
      if (!Object.keys(DB.ekskulUmum._semua).length) delete DB.ekskulUmum._semua;
    }
  };

  /* Hanya siswa pada semester yang sama yang ikut berubah. */
  window.terapkanKeteranganEkskulKeSemua = function (rec, nama, teks) {
    var id = ekskulId(nama);
    if (!id) return 0;
    var kunci = kunciEkskul(rec && rec.tahun, rec && rec.semester);
    var jumlah = 0;
    DB.students.forEach(function (s) {
      Object.keys(s.records || {}).forEach(function (k) {
        if (kunciEkskul(String(k).split('|')[0], String(k).split('|')[1]) !== kunci) return;
        var r = s.records[k];
        if (!r || !Array.isArray(r.ekskul)) return;
        r.ekskul.forEach(function (e) {
          if (ekskulId(e.nama) === id) { e.keterangan = teks; jumlah++; }
        });
      });
    });
    return jumlah;
  };

  function pasangKotakTahunEkskul() {
    if (document.getElementById('ekskulUmumTahun')) return true;
    var sel = document.getElementById('ekskulUmumKelas');
    if (!sel) return false;
    var row = sel.closest ? sel.closest('.row') : null;
    if (!row) return false;
    var label = document.createElement('label');
    label.style.fontSize = '12.5px';
    label.innerHTML = 'Tahun Pelajaran <input id="ekskulUmumTahun" placeholder="2025/2026" autocomplete="off" style="width:118px">';
    row.insertBefore(label, row.firstChild);
    var inp = document.getElementById('ekskulUmumTahun');
    inp.value = tahunDefault();
    inp.addEventListener('change', function () {
      var t = thRapi(inp.value);
      if (t) inp.value = t;
      renderEkskulUmum();
    });
    return true;
  }

  function tahunEkskul() {
    var inp = document.getElementById('ekskulUmumTahun');
    return thRapi(inp && inp.value) || tahunDefault();
  }
  function semEkskul() {
    var el = document.getElementById('ekskulUmumSem');
    return semRapi(el && el.value);
  }

  window.renderEkskulUmum = function () {
    var wadah = document.getElementById('ekskulUmumWrap');
    if (!wadah) return;
    pasangKotakTahunEkskul();
    var c = PAKET[paketAktifApp()];
    var selKelas = document.getElementById('ekskulUmumKelas');
    if (selKelas && !selKelas.dataset.siap) {
      selKelas.innerHTML = (c.kelasList || []).map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('');
      selKelas.dataset.siap = '1';
    }
    var th = tahunEkskul();
    var sem = semEkskul();
    var grup = grupEkskul(th, sem);
    var nama = namaKegiatanEkskul('');
    wadah.innerHTML = '<table class="nilai-table"><thead><tr>' +
      '<th>Kegiatan</th><th>Keterangan untuk semua siswa</th></tr></thead><tbody>' +
      nama.map(function (n) {
        var id = ekskulId(n);
        var isi = grup[id] || '';
        return '<tr><td>' + esc(n) + '</td><td>' +
          '<input data-ekskumum="' + esc(n) + '" value="' + esc(isi) + '" placeholder="' + esc(keteranganEkskulBawaan('A')) + '"></td></tr>';
      }).join('') + '</tbody></table>';
    var info = document.getElementById('ekskulUmumInfo');
    if (info) info.textContent = nama.length + ' kegiatan. Kalimat berlaku untuk SEMUA siswa pada semester ' + sem + ' tahun ' + th + '.';
  };

  window.simpanEkskulUmum = function () {
    var status = document.getElementById('statusEkskulUmum');
    var th = tahunEkskul();
    var sem = semEkskul();
    var kunci = kunciEkskul(th, sem);
    if (!DB.ekskulUmum || typeof DB.ekskulUmum !== 'object') DB.ekskulUmum = {};
    var isi = {};
    $$('#ekskulUmumWrap [data-ekskumum]').forEach(function (el) {
      var t = String(el.value || '').trim();
      if (t) isi[ekskulId(el.dataset.ekskumum)] = t;
    });
    if (Object.keys(isi).length) DB.ekskulUmum[kunci] = isi;
    else delete DB.ekskulUmum[kunci];
    if (DB.ekskulUmum._semua) {
      Object.keys(DB.ekskulUmum._semua).forEach(function (id) {
        if (isi[id]) DB.ekskulUmum._semua[id] = isi[id];
        else delete DB.ekskulUmum._semua[id];
      });
      if (!Object.keys(DB.ekskulUmum._semua).length) delete DB.ekskulUmum._semua;
    }
    var jumlahSiswa = 0;
    DB.students.forEach(function (st) {
      Object.keys(st.records || {}).forEach(function (k) {
        if (kunciEkskul(String(k).split('|')[0], String(k).split('|')[1]) !== kunci) return;
        var r = st.records[k];
        if (!r || !Array.isArray(r.ekskul)) return;
        r.ekskul.forEach(function (e) {
          var id = ekskulId(e.nama);
          if (!id) return;
          e.keterangan = isi[id] || '';
        });
        jumlahSiswa++;
      });
    });
    save(); renderEkskulUmum(); renderEkskulForm(); renderPreview();
    var jumlah = Object.keys(isi).length;
    if (status) {
      status.className = 'status ' + (jumlah ? 'ok' : 'warn');
      status.textContent = jumlah
        ? jumlah + ' kalimat disimpan untuk semua siswa semester ' + sem + ' ' + th + ' (' + jumlahSiswa + ' catatan siswa).'
        : 'Keterangan semester ' + sem + ' ' + th + ' dikosongkan.';
    }
    if (typeof toast === 'function') toast('Keterangan ekstrakurikuler disimpan untuk semester ' + sem + ' ' + th + '.', 'ok');
  };

  window.kosongkanEkskulUmum = function () {
    var th = tahunEkskul();
    var sem = semEkskul();
    if (!confirm('Kosongkan keterangan ekstrakurikuler semester ' + sem + ' ' + th + '?\nSemester lain tidak ikut berubah.')) return;
    var kunci = kunciEkskul(th, sem);
    if (DB.ekskulUmum) delete DB.ekskulUmum[kunci];
    DB.students.forEach(function (st) {
      Object.keys(st.records || {}).forEach(function (k) {
        if (kunciEkskul(String(k).split('|')[0], String(k).split('|')[1]) !== kunci) return;
        var r = st.records[k];
        if (!r || !Array.isArray(r.ekskul)) return;
        r.ekskul.forEach(function (e) { e.keterangan = ''; });
      });
    });
    save(); renderEkskulUmum(); renderEkskulForm(); renderPreview();
    var status = document.getElementById('statusEkskulUmum');
    if (status) { status.className = 'status warn'; status.textContent = 'Keterangan semester ' + sem + ' ' + th + ' dikosongkan.'; }
  };

  /* ---------------- 5. Daftar hadir per kelas + tahun + semester ---------------- */
  function pasangKotakTahunAbsen() {
    if (document.getElementById('absensiTahun')) return true;
    var sel = document.getElementById('absensiKelas');
    if (!sel) return false;
    var row = sel.closest ? sel.closest('.row') : null;
    if (!row) return false;
    var label = document.createElement('label');
    label.style.fontSize = '12.5px';
    label.innerHTML = 'Tahun Pelajaran <input id="absensiTahun" placeholder="2025/2026" autocomplete="off" style="width:118px">';
    row.insertBefore(label, row.firstChild);
    var inp = document.getElementById('absensiTahun');
    inp.value = tahunDefault();
    inp.addEventListener('change', function () {
      var t = thRapi(inp.value);
      if (t) inp.value = t;
      renderAbsensiGrid();
    });
    return true;
  }

  function tahunAbsen() {
    var inp = document.getElementById('absensiTahun');
    return thRapi(inp && inp.value) || tahunDefault();
  }
  function semAbsen() {
    var el = document.getElementById('absensiSem');
    return semRapi(el && el.value);
  }

  window.renderAbsensiGrid = function () {
    var wadah = document.getElementById('absensiGrid');
    if (!wadah) return;
    pasangKotakTahunAbsen();
    var c = PAKET[paketAktifApp()];
    var selKelas = document.getElementById('absensiKelas');
    var selSem = document.getElementById('absensiSem');
    if (selKelas && !selKelas.dataset.siap) {
      selKelas.innerHTML = (c.kelasList || []).map(function (k) { return '<option>' + esc(k) + '</option>'; }).join('');
      var recAktif = typeof activeRec === 'function' ? activeRec() : null;
      if (recAktif && recAktif.kelas != null && (c.kelasList || []).map(String).indexOf(String(recAktif.kelas)) >= 0) {
        selKelas.value = String(recAktif.kelas);
      }
      if (selSem && recAktif && recAktif.semester) selSem.value = recAktif.semester;
      selKelas.dataset.siap = '1';
    }
    var th = tahunAbsen();
    var sem = semAbsen();
    var kelas = selKelas ? selKelas.value : '';
    var kunci = thRapi(th) + '|' + sem;
    var baris = [];
    DB.students.forEach(function (st) {
      var rec = st.records && st.records[kunci] ? st.records[kunci] : null;
      var kelasRec = rec && rec.kelas ? String(rec.kelas).trim() : '';
      var kelasSis = '';
      try { kelasSis = String(kelasSiswa(st) || '').trim(); } catch (e) { kelasSis = ''; }
      if ((kelasRec || kelasSis) !== String(kelas || '').trim()) return;
      baris.push({ s: st, r: rec });
    });
    baris.sort(function (a, b) { return String(a.s.nama || '').localeCompare(String(b.s.nama || ''), 'id'); });
    var sel = ['izin', 'sakit', 'alpa'];
    wadah.innerHTML = '<table class="nilai-table"><thead><tr>' +
      '<th>No</th><th>Nama Peserta Didik</th><th>Izin</th><th>Sakit</th><th>Alpa</th></tr></thead><tbody>' +
      (baris.length ? baris.map(function (b, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(b.s.nama || '') + '</td>' +
          sel.map(function (a) {
            var v = b.r ? absensiTampil((b.r.absensi || {})[a]) : '-';
            return '<td><input class="num" data-absen-sid="' + esc(b.s.id) + '" data-absen-tahun="' + esc(th) + '" data-absen-semester="' + esc(sem) + '" data-absen-jenis="' + a + '" value="' + esc(v) + '"></td>';
          }).join('') + '</tr>';
      }).join('') : '<tr><td colspan="5">Belum ada siswa di kelas ini.</td></tr>') +
      '</tbody></table>';
    var info = document.getElementById('absensiInfo');
    if (info) info.textContent = baris.length
      ? baris.length + ' siswa kelas ' + kelas + ', semester ' + sem + ' tahun ' + th + '. Tulis 0 bila tidak ada, lalu klik Simpan.'
      : 'Belum ada siswa kelas ' + kelas + ' pada semester ' + sem + ' tahun ' + th + '.';
  };

  window.simpanAbsensiGrid = function () {
    var status = document.getElementById('statusAbsensi');
    var jumlah = 0;
    var siswa = {};
    $$('#absensiGrid [data-absen-sid]').forEach(function (el) {
      var st = DB.students.find(function (x) { return x.id === el.dataset.absenSid; });
      if (!st) return;
      var th = thRapi(el.dataset.absenTahun) || tahunAbsen();
      var sem = semRapi(el.dataset.absenSemester);
      var kunci = th + '|' + sem;
      var baru = !(st.records && st.records[kunci]);
      var rec = ensureRecord(st, kunci);
      if (baru) {
        var kelas = document.getElementById('absensiKelas');
        if (kelas && kelas.value) rec.kelas = kelas.value;
        rec.tingkatan = (typeof tingkatanDariKelas === 'function' && tingkatanDariKelas(rec.kelas)) || rec.tingkatan;
      }
      if (!rec.absensi) rec.absensi = { izin: '-', sakit: '-', alpa: '-' };
      var t = String(el.value || '').trim();
      rec.absensi[el.dataset.absenJenis] = t === '' ? '-' : t;
      jumlah++;
      siswa[st.id] = 1;
    });
    save(); renderEkskulForm(); renderPreview();
    var n = Object.keys(siswa).length;
    if (status) {
      status.className = 'status ' + (n ? 'ok' : 'warn');
      status.textContent = n ? 'Daftar hadir disimpan untuk ' + n + ' siswa.' : 'Belum ada siswa untuk disimpan.';
    }
    if (typeof toast === 'function') toast('Daftar hadir disimpan.', 'ok');
  };

  /* Pasang ulang pendengar lama ke fungsi baru. */
  (function pasangUlang() {
    ['btnSimpanEkskulUmum', 'btnHapusEkskulUmum', 'btnSimpanAbsensi', 'btnNolAbsensi'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b || b.__v9pasang) return;
      b.__v9pasang = true;
      var klon = b.cloneNode(true);
      klon.__v9pasang = true;
      b.parentNode.replaceChild(klon, b);
      if (id === 'btnSimpanEkskulUmum') klon.addEventListener('click', function () { window.simpanEkskulUmum(); });
      if (id === 'btnHapusEkskulUmum') klon.addEventListener('click', function () { window.kosongkanEkskulUmum(); });
      if (id === 'btnSimpanAbsensi') klon.addEventListener('click', function () { window.simpanAbsensiGrid(); });
      if (id === 'btnNolAbsensi') klon.addEventListener('click', function () { $$('#absensiGrid [data-absen-sid]').forEach(function (el) { el.value = '0'; }); });
    });
    ['ekskulUmumKelas', 'ekskulUmumSem'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.__v9pasang) return;
      el.__v9pasang = true;
      el.addEventListener('change', function () { window.renderEkskulUmum(); });
    });
    ['absensiKelas', 'absensiSem'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.__v9pasang) return;
      el.__v9pasang = true;
      el.addEventListener('change', function () { window.renderAbsensiGrid(); });
    });
  })();

  /* Teks bantuan: semester, bukan "kelas dan semester apa saja". */
  function perbaikiTeks() {
    $$('.card .hint').forEach(function (el) {
      if (!el.textContent) return;
      if (el.textContent.indexOf('kelas dan semester apa saja') >= 0) {
        el.innerHTML = 'Tulis satu kalimat per kegiatan. Kalimat ini berlaku untuk <b>semua siswa</b> pada satu semester (tahun pelajaran + Ganjil/Genap). Pilih tahun dan semester di atas. Sama saja dengan mengetik di kolom <b>Keterangan</b> pada kartu siswa: satu kalimat langsung berlaku untuk semua siswa di semester itu. Kolom kosong memakai kalimat bawaan sesuai predikat.';
      }
    });
  }

  function mulai() {
    pasangKotakTahunDraf();
    pasangKotakTahunEkskul();
    pasangKotakTahunAbsen();
    perbaikiTeks();
    try { renderEkskulUmum(); renderAbsensiGrid(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai);
  else mulai();
  setTimeout(mulai, 600);
})();
