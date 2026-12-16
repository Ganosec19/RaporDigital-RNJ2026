/* PATCH v11 — Tanggal rapor & Capaian kompetensi untuk SEMUA siswa
   -------------------------------------------------------------------
   1. Tanggal pembagian rapor disimpan sekali per semester (DB.tglBagikan)
      dan dipakai semua siswa di semester itu: panel Cetak, menu 3,
      pratinjau, dan PDF (cetak satu siswa maupun semua siswa).
   2. Panel "Tanggal pembagian rapor" (menu Cetak) bisa diisi langsung:
      klik Ubah -> isi -> Simpan ke semua siswa.
   3. Kolom "Tempat & tanggal rapor" di menu 3 juga otomatis menyimpan
      ke semua siswa semester itu. Tombol "Simpan tanggal ini ke semua
      siswa" tetap ada.
   4. Data lama: bila satu siswa sudah punya tanggal di suatu semester,
      tanggal itu disalin otomatis ke semua siswa semester tersebut.
   5. Capaian kompetensi: mengubah kolom Capaian di menu 3 (atau
      menyimpan capaian bersama di Langkah 4) menyimpan capaian untuk
      semua siswa di kelas & semester itu, jadi rapor semua siswa sama.
   6. Pilihan cetak "Semua semester — rapor lengkap (5 semester)" di
      kotak semester pratinjau dan di menu Cetak, di samping pilihan
      6 semester (semua semester yang ada) dan pilihan per semester.
   7. Tulisan "NIP:" di rapor dicetak kapital.
   Nilai, KKM, kehadiran, ekstrakurikuler, dan catatan tidak diubah.
   Masing-masing siswa tetap dicetak di rapor terpisah. */
(function () {
  'use strict';
  if (window.__tglSemua) return;
  window.__tglSemua = 1;

  var editKey = null;

  function escT(v) {
    if (typeof esc === 'function') return esc(v);
    return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function dbSiap() {
    try { return !!DB && typeof DB === 'object' && Array.isArray(DB.students); } catch (e) { return false; }
  }
  function petaTgl() {
    if (!DB.tglBagikan || typeof DB.tglBagikan !== 'object') DB.tglBagikan = {};
    return DB.tglBagikan;
  }
  function tglShared(k) {
    try {
      var p = DB.tglBagikan && DB.tglBagikan[k];
      return String(p == null ? '' : p).trim();
    } catch (e) { return ''; }
  }
  function kunciDariRec(rec) {
    if (!rec) return '';
    var th = String(rec.tahun || '').trim();
    if (!th) return '';
    var sm = /genap/i.test(String(rec.semester || '')) ? 'Genap'
      : (/ganjil/i.test(String(rec.semester || '')) ? 'Ganjil' : '');
    return sm ? (th + '|' + sm) : '';
  }
  function semuaKunci() {
    var ada = {};
    if (!dbSiap()) return [];
    DB.students.forEach(function (x) {
      Object.keys((x && x.records) || {}).forEach(function (k) {
        if (x.records[k]) ada[k] = 1;
      });
    });
    var keys = Object.keys(ada);
    try { keys.sort(urutKunciSemester); } catch (e) { keys.sort(); }
    return keys;
  }
  function siswaPunya(k) {
    if (!dbSiap()) return [];
    return DB.students.filter(function (x) { return x && x.records && x.records[k]; });
  }
  function tglTampil(k) {
    var t = tglShared(k);
    if (t) return t;
    var daftar = siswaPunya(k);
    for (var i = 0; i < daftar.length; i++) {
      var r = daftar[i].records[k];
      var s = String((r && r.ttdTeks) || '').trim();
      if (s) return s;
      if (r && r.tanggal) {
        try {
          return (String(r.tempat || '').trim() ? String(r.tempat).trim() + ', ' : '') +
            (typeof tanggalIndo === 'function' ? tanggalIndo(r.tanggal) : r.tanggal);
        } catch (e) {}
      }
    }
    return '';
  }
  function jumlahPunya(k) { return siswaPunya(k).length; }

  /* Simpan (atau kosongkan) tanggal satu semester untuk semua siswa. */
  function setShared(k, teks, opt) {
    opt = opt || {};
    teks = String(teks == null ? '' : teks).trim();
    var daftar = siswaPunya(k);
    var p = String(k).split('|');
    if (opt.confirm) {
      var pesan = teks
        ? 'Simpan tanggal "' + teks + '" untuk semester ' + p[0] + ' — ' + p[1] + ' ke ' + daftar.length + ' siswa sekaligus?\n\n' +
          'Tanggal ini dipakai semua siswa di semester itu. Nilai, capaian, dan data lain tidak diubah. Tiap siswa tetap dicetak di rapor masing-masing.'
        : 'Kosongkan tanggal semester ' + p[0] + ' — ' + p[1] + ' untuk semua siswa (' + daftar.length + ' siswa)?\n\nRapor akan mencetak garis titik-titik.';
      var ok = false;
      try { ok = window.confirm(pesan); } catch (e) { ok = false; }
      if (!ok) return false;
    }
    petaTgl();
    if (teks) DB.tglBagikan[k] = teks; else delete DB.tglBagikan[k];
    daftar.forEach(function (x) {
      var r = x.records && x.records[k];
      if (!r) return;
      if (teks) {
        r.ttdTeks = teks;
      } else {
        r.ttdTeks = '';
        r.tanggal = '';
        r.tempat = '';
      }
    });
    try { save(); } catch (e) {}
    try {
      renderTanggalCetak();
      try { renderRecPick(); } catch (e) {}
      if (!opt.noForm) { try { renderRecForm(); } catch (e) {} }
      try { syncPreviewSelects(); } catch (e) {}
      if (typeof schedulePreview === 'function') schedulePreview();
      else { try { renderPreview(); } catch (e) {} }
      info();
    } catch (e) {}
    try {
      if (teks) toast('Tanggal "' + teks + '" disimpan untuk ' + daftar.length + ' siswa (semester ' + p[0] + ' — ' + p[1] + ').', 'ok');
      else toast('Tanggal semester ' + p[0] + ' — ' + p[1] + ' dikosongkan untuk semua siswa.', 'ok');
    } catch (e) {}
    return true;
  }

  /* Data lama: tanggal yang baru ada di satu siswa disalin ke semua siswa
     pada semester yang sama. Hanya jalan bila ada yang berubah. */
  function pastikanBagikan() {
    if (!dbSiap()) return false;
    petaTgl();
    var ubah = false;
    semuaKunci().forEach(function (k) {
      var shared = tglShared(k);
      var daftar = siswaPunya(k);
      if (!shared) {
        for (var i = 0; i < daftar.length; i++) {
          var r = daftar[i].records[k];
          var t = String((r && r.ttdTeks) || '').trim();
          if (!t && r && r.tanggal) {
            try {
              t = (String(r.tempat || '').trim() ? String(r.tempat).trim() + ', ' : '') +
                (typeof tanggalIndo === 'function' ? tanggalIndo(r.tanggal) : r.tanggal);
            } catch (e) { t = ''; }
          }
          if (t) { shared = t; break; }
        }
        if (shared) { DB.tglBagikan[k] = shared; ubah = true; }
      }
      if (shared) {
        daftar.forEach(function (x) {
          var rec = x.records[k];
          if (rec && String(rec.ttdTeks || '').trim() !== shared) {
            rec.ttdTeks = shared;
            ubah = true;
          }
        });
      }
    });
    if (ubah) { try { save(); } catch (e) {} }
    return ubah;
  }

  /* ---------------- panel "Tanggal pembagian rapor" ---------------- */
  function renderTanggalCetak() {
    var list = document.getElementById('tglList');
    if (!list) return;
    if (!dbSiap()) { list.innerHTML = '<span class="empty">Belum ada data.</span>'; return; }
    var keys = semuaKunci();
    if (!keys.length) {
      list.innerHTML = '<span class="empty">Belum ada siswa atau semester di paket ini. Tambah siswa di menu 2, atau unggah Excel di menu 4.</span>';
      return;
    }
    var s = (typeof activeSiswa === 'function') ? activeSiswa() : null;
    var aktifK = s && s.aktif;
    list.innerHTML = keys.map(function (k) {
      var p = String(k).split('|');
      var th = p[0], sm = p[1] || '';
      var isi = tglTampil(k);
      var n = jumlahPunya(k);
      if (editKey === k) {
        return '<div class="tgl-row aktif" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">' +
          '<span class="lbl" style="flex:1 1 120px">' + escT(th + ' — ' + sm) + '</span>' +
          '<input id="tglEditInput" type="text" value="' + escT(isi) + '" placeholder="Contoh: Jakarta, 20 Desember 2024" autocomplete="off" spellcheck="false" style="flex:1 1 220px;min-width:0">' +
          '<div class="row" style="gap:6px;flex:0 0 100%;margin:0;flex-wrap:wrap">' +
            '<button class="btn btn-primary btn-sm" type="button" data-tgl-simpan="' + escT(k) + '">Simpan ke semua siswa</button>' +
            '<button class="btn btn-sm" type="button" data-tgl-batal="' + escT(k) + '">Batal</button>' +
            '<button class="btn btn-sm btn-danger" type="button" data-tgl-kosong="' + escT(k) + '">Kosongkan</button>' +
          '</div>' +
          '<div class="hint" style="flex:0 0 100%;margin:0;font-size:11.5px">Tanggal ini dipakai semua ' + n + ' siswa di semester ini. Nilai, capaian, dan data lain tidak berubah.</div>' +
        '</div>';
      }
      return '<div class="tgl-row' + (k === aktifK ? ' aktif' : '') + '">' +
        '<span class="lbl">' + escT(th + ' — ' + sm) + '</span>' +
        '<span class="isi' + (isi ? '' : ' kosong') + '">' + escT(isi || 'Belum diisi') +
          '<span style="display:block;font-size:11px;color:#64748b;font-style:normal">sama untuk semua ' + n + ' siswa</span></span>' +
        '<button class="btn btn-sm" type="button" data-tgl-ubah="' + escT(k) + '">Ubah</button>' +
      '</div>';
    }).join('');
  }
  window.renderTanggalCetak = renderTanggalCetak;

  function perbaruiTeksPanel() {
    try {
      var list = document.getElementById('tglList');
      if (!list || !list.closest) return;
      var card = list.closest('.card');
      if (!card) return;
      var ps = card.querySelectorAll('p.hint');
      if (ps[0]) ps[0].textContent = 'Tanggal dicetak di halaman tanda tangan. Tanggal disimpan per semester dan dipakai semua siswa pada semester itu, jadi Ganjil dan Genap bisa berbeda. Bila kosong, rapor mencetak garis titik-titik.';
      if (ps[1]) ps[1].innerHTML = '<b>Cara mengisi:</b> klik <b>Ubah</b> di baris semester, isi tempat &amp; tanggal, lalu klik <b>Simpan ke semua siswa</b>. Tanggal itu langsung dipakai semua siswa di semester tersebut, baik saat mencetak satu siswa maupun semua siswa.';
      if (ps[2]) ps[2].textContent = 'Daftar ini memuat semua semester di paket ini, bukan hanya siswa yang sedang dibuka. Bisa juga diisi lewat kolom Tempat & tanggal rapor di menu Nilai — Ketik Manual; hasilnya sama untuk semua siswa.';
    } catch (e) {}
  }

  /* ---------------- tampilan tanggal: pakai tanggal bersama ---------------- */
  var asliTTR = window.teksTanggalRec;
  window.teksTanggalRec = function (rec) {
    try {
      var k = kunciDariRec(rec);
      var sh = k ? tglShared(k) : '';
      if (sh) return sh;
    } catch (e) {}
    return asliTTR ? asliTTR.apply(this, arguments) : '';
  };

  var asliTgl = window.teksTanggal;
  window.teksTanggal = function (rec, school) {
    try {
      var k = kunciDariRec(rec);
      var sh = k ? tglShared(k) : '';
      if (sh) return escT(sh);
    } catch (e) {}
    return asliTgl ? asliTgl.apply(this, arguments) : '';
  };

  /* ---------------- menu 3: kolom tanggal & tombol ---------------- */
  function info() {
    var el = document.getElementById('tglSemuaInfo');
    if (!el) return;
    try {
      var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
      if (!s || !s.aktif) { el.textContent = ''; return; }
      var k = s.aktif;
      var ada = siswaPunya(k).length;
      var lain = (DB.students || []).length - ada;
      var p = String(k).split('|');
      var t = tglShared(k);
      el.textContent = 'Semester ' + p[0] + ' — ' + p[1] + ': ' + ada + ' siswa' +
        (lain > 0 ? ' (' + lain + ' siswa lain belum punya semester ini)' : '') +
        (t ? ' · tanggal: ' + t + ' (sama untuk semua)' : '');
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
          h.textContent = 'Mengetik di kolom Tempat & tanggal rapor langsung menyimpan tanggal itu ke semua siswa pada semester yang sedang dibuka. Tombol di atas melakukan hal yang sama. Nilai dan data lain tidak diubah.';
          row.parentNode.insertBefore(h, row.nextSibling);
        }
      }
      info();
    } catch (e) {}
  }

  function terapkan() {
    try {
      var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
      if (!s) { toast('Belum ada siswa.', 'err'); return; }
      var k = s.aktif;
      if (!k || !s.records || !s.records[k]) { toast('Buka dulu satu semester di Langkah 1.', 'err'); return; }
      var inp = document.querySelector('#recForm [data-rec="ttdTeks"]') || document.querySelector('[data-rec="ttdTeks"]');
      var teks = String(inp ? inp.value : tglShared(k)).trim();
      if (!teks) { toast('Isi dulu kolom Tempat & tanggal rapor, lalu klik tombol ini.', 'err'); return; }
      setShared(k, teks, { confirm: true });
    } catch (e) {
      try { toast('Gagal menyimpan tanggal ke semua siswa.', 'err'); } catch (x) {}
    }
  }

  /* Saat form semester dirender: kolom tanggal memakai tanggal bersama. */
  var asliRenderRecForm = window.renderRecForm;
  window.renderRecForm = function () {
    var out = asliRenderRecForm ? asliRenderRecForm.apply(this, arguments) : undefined;
    try {
      var inp = document.querySelector('#recForm [data-rec="ttdTeks"]');
      if (inp) {
        var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
        var k = s && s.aktif;
        if (k) {
          var rec = s.records && s.records[k];
          var sh = tglShared(k);
          if (sh) {
            if (!String(inp.value || '').trim()) inp.value = sh;
            if (rec && String(rec.ttdTeks || '').trim() !== sh) {
              rec.ttdTeks = sh;
              try { save(); } catch (e) {}
            }
          }
        }
        var f = inp.closest ? inp.closest('.field') : null;
        var h = f ? f.querySelector('.hint') : null;
        if (h) h.innerHTML = 'Tanggal ini dipakai <b>semua siswa</b> pada semester yang sedang dibuka dan otomatis tersimpan ke semua siswa saat diketik. Daftar semua semester ada di menu Cetak. Bila dikosongkan, rapor mencetak kotak titik-titik.';
      }
    } catch (e) {}
    return out;
  };

  /* ---------------- Capaian kompetensi: sama untuk semua siswa ---------------- */
  function ubahCapaian(kunci, key, mentah) {
    var teks = String(mentah == null ? '' : mentah).trim();
    var pakai = teks && typeof denganAwalanPesertaDidik === 'function'
      ? denganAwalanPesertaDidik(teks) : teks;
    if (!DB.capaianUmum || typeof DB.capaianUmum !== 'object') DB.capaianUmum = {};
    var ubah = false;
    if (pakai) {
      var g = DB.capaianUmum[kunci] || {};
      if (g[key] !== pakai) { g[key] = pakai; DB.capaianUmum[kunci] = g; ubah = true; }
    }
    /* Semua siswa memakai capaian bersama: salinan per siswa dibuang. */
    DB.students.forEach(function (x) {
      Object.keys((x && x.records) || {}).forEach(function (k) {
        var r = x.records[k];
        if (!r) return;
        var kk = '';
        try { kk = kunciCapaianUmum(r.kelas, r.semester); } catch (e) {}
        if (kk !== kunci) return;
        if (r.capaian && typeof r.capaian === 'object') {
          Object.keys(r.capaian).forEach(function (mk) {
            if (r.capaian[mk] != null) { delete r.capaian[mk]; ubah = true; }
          });
        }
      });
    });
    if (ubah) { try { save(); } catch (e) {} }
    return pakai;
  }

  var asliSimpanCap = window.simpanCapaianUmum;
  window.simpanCapaianUmum = function () {
    var out = asliSimpanCap ? asliSimpanCap.apply(this, arguments) : undefined;
    try {
      var elK = document.getElementById('capUmumKelas');
      var elS = document.getElementById('capUmumSem');
      var kelas = elK ? elK.value : '';
      var sem = elS ? elS.value : 'Ganjil';
      var kunci = kunciCapaianUmum(kelas, sem);
      var ubah = false;
      DB.students.forEach(function (x) {
        Object.keys((x && x.records) || {}).forEach(function (k) {
          var r = x.records[k];
          if (!r) return;
          var kk = '';
          try { kk = kunciCapaianUmum(r.kelas, r.semester); } catch (e) {}
          if (kk !== kunci) return;
          if (r.capaian && typeof r.capaian === 'object' && Object.keys(r.capaian).length) {
            r.capaian = {};
            ubah = true;
          }
        });
      });
      if (ubah) {
        save();
        try { renderNilaiEditor(); } catch (e) {}
        try { renderCapaianUmum(); } catch (e) {}
        try { schedulePreview(); } catch (e) {}
      }
    } catch (e) {}
    return out;
  };

  var asliApplyCap = window.applyCapaian;
  window.applyCapaian = function () {
    var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
    var rec = s && s.records && s.records[s.aktif];
    var sebelum = rec && rec.capaian ? JSON.parse(JSON.stringify(rec.capaian)) : {};
    var out = asliApplyCap ? asliApplyCap.apply(this, arguments) : undefined;
    try {
      if (!rec) return out;
      var kunci = kunciCapaianUmum(rec.kelas, rec.semester);
      if (!DB.capaianUmum || typeof DB.capaianUmum !== 'object') DB.capaianUmum = {};
      var g = DB.capaianUmum[kunci] || {};
      var ubah = false;
      Object.keys(rec.capaian || {}).forEach(function (mk) {
        if (rec.capaian[mk] !== sebelum[mk]) {
          var t = String(rec.capaian[mk] || '').trim();
          if (t) {
            g[mk] = typeof denganAwalanPesertaDidik === 'function' ? denganAwalanPesertaDidik(t) : t;
            ubah = true;
          }
        }
      });
      if (ubah) {
        DB.capaianUmum[kunci] = g;
        DB.students.forEach(function (x) {
          Object.keys((x && x.records) || {}).forEach(function (k) {
            var r = x.records[k];
            if (!r) return;
            var kk = '';
            try { kk = kunciCapaianUmum(r.kelas, r.semester); } catch (e) {}
            if (kk !== kunci) return;
            if (r.capaian && typeof r.capaian === 'object') r.capaian = {};
          });
        });
        save();
        try { renderCapaianUmum(); } catch (e) {}
        try { renderNilaiEditor(); } catch (e) {}
        try { schedulePreview(); } catch (e) {}
      }
    } catch (e) {}
    return out;
  };

  /* ---------------- tulisan NIP kapital di rapor cetak ---------------- */
  ['halamanKeteranganDiri', 'halamanEkstrakurikuler'].forEach(function (nama) {
    var asli = window[nama];
    if (typeof asli !== 'function') return;
    window[nama] = function () {
      var html = asli.apply(this, arguments);
      return String(html == null ? '' : html).replace(/>Nip:/g, '>NIP:');
    };
  });

  /* ---------------- pilihan "Semua semester — 5 semester" ---------------- */
  function halamanSiswaN(s, batas) {
    var paket = s.paket || 'A';
    var keys = recList(s).slice(0, batas || 5);
    var out = [];
    if (!keys.length) return [renderRapor(s, ensureRecord(s), DB.school)];
    out.push(halamanSampul(s, ensureRecord(s, keys[0]), DB.school, paket));
    if (keys.length > 1) {
      var awal = ensureRecord(s, keys[0]);
      out.push(halamanIdentitasSekolah(s, awal, DB.school, paket));
      out.push(halamanKeteranganDiri(s, awal, DB.school, paket));
    }
    keys.forEach(function (k) {
      var rec = ensureRecord(s, k);
      if (keys.length === 1) {
        out.push(halamanIdentitasSekolah(s, rec, DB.school, paket));
        out.push(halamanKeteranganDiri(s, rec, DB.school, paket));
      }
      out.push(halamanLembarIsi(s, rec, DB.school, paket));
      out.push(halamanEkstrakurikuler(s, rec, DB.school, paket));
    });
    return out;
  }

  var asliRenderPreview = window.renderPreview;
  window.renderPreview = function () {
    try {
      if (ui.previewLima) {
        var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
        var stage = document.getElementById('stage');
        if (s && stage) {
          /* Siswa dengan 5 semester saja: "5 semester" sama dengan semua semester. */
          if (recList(s).length <= 5) { ui.previewLima = false; ui.previewSemua = true; }
          else {
            stage.style.zoom = 1;
            stage.innerHTML = halamanSiswaN(s, 5).join('');
            fitPages(stage);
            zoomStage();
            requestAnimationFrame(function () { try { fitPages(stage, false); } catch (e) {} });
            syncPreviewSelects();
            return;
          }
        }
      }
    } catch (e) {}
    return asliRenderPreview ? asliRenderPreview.apply(this, arguments) : undefined;
  };

  window.syncPreviewSelects = function () {
    var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
    if (!s) return;
    var selS = document.getElementById('previewStudent');
    if (selS) {
      selS.innerHTML = DB.students.map(function (x) {
        return '<option value="' + escT(x.id) + '"' + (x.id === s.id ? ' selected' : '') + '>' + escT(x.nama || '(tanpa nama)') + '</option>';
      }).join('');
    }
    var recSel = document.getElementById('previewRecord');
    if (!recSel) return;
    var keys = recList(s);
    var bisaLima = keys.length > 5;
    if (!bisaLima && ui.previewLima) { ui.previewLima = false; ui.previewSemua = true; }
    var html = '';
    html += '<option value="__semua__"' + (!ui.previewLima && ui.previewSemua ? ' selected' : '') + '>Semua semester — rapor lengkap (' + keys.length + ' semester)</option>';
    if (bisaLima) {
      html += '<option value="__lima__"' + (ui.previewLima ? ' selected' : '') + '>Semua semester — rapor lengkap (5 semester)</option>';
    }
    html += keys.map(function (k) {
      var p = String(k).split('|');
      return '<option value="' + escT(k) + '"' + (!ui.previewSemua && !ui.previewLima && k === s.aktif ? ' selected' : '') + '>' + escT(p[0] + ' — ' + p[1]) + '</option>';
    }).join('');
    recSel.innerHTML = html;
    if (typeof updatePrintInfo === 'function') { try { updatePrintInfo(); } catch (e) {} }
  };

  /* Menu Cetak: "Semua semester" versi 5 semester (semester 1–5). */
  window.printJobs = function () {
    var scope = document.getElementById('printScope').value;
    var mode = document.getElementById('printSemester').value;
    var kelas = document.getElementById('printKelas').value;
    var dipilihSiswa = pilihanSiswaCetak();
    var dipilihSemester = pilihanSemesterCetak();
    var list;
    if (scope === 'active') list = [activeSiswa()].filter(Boolean);
    else if (scope === 'pilih') list = DB.students.filter(function (s) { return dipilihSiswa.has(s.id); });
    else if (scope === 'kelas') list = DB.students.filter(function (s) { return kelasDariSiswa(s).indexOf(kelas) >= 0; });
    else list = DB.students.slice();
    var out = [];
    list.forEach(function (s) {
      var semua = recList(s);
      var keys;
      if (mode === 'aktif') {
        ensureRecord(s);
        var cocok = scope === 'kelas' ? semua.filter(function (k) { return String((s.records[k] || {}).kelas || '').trim() === kelas; }) : [];
        keys = cocok.length ? [cocok[cocok.length - 1]] : [s.aktif];
      } else if (mode === 'semua' || mode === 'lima') {
        var cocok2 = scope === 'kelas' ? semua.filter(function (k) { return String((s.records[k] || {}).kelas || '').trim() === kelas; }) : semua;
        keys = cocok2.length ? cocok2 : semua;
        if (mode === 'lima') keys = keys.slice(0, 5);
      } else {
        keys = semua.filter(function (k) { return dipilihSemester.has(k); });
      }
      keys.forEach(function (k) { out.push({ siswa: s, key: k }); });
    });
    return out;
  };

  function pasangOpsiCetak() {
    try {
      var sel = document.getElementById('printSemester');
      if (!sel || sel.querySelector('option[value="lima"]')) return;
      var opt = document.createElement('option');
      opt.value = 'lima';
      opt.textContent = 'Semua semester — rapor lengkap (5 semester)';
      var optSemua = sel.querySelector('option[value="semua"]');
      if (optSemua && optSemua.nextSibling) sel.insertBefore(opt, optSemua.nextSibling);
      else sel.appendChild(opt);
    } catch (e) {}
  }

  /* Pilihan "__lima__" di kotak semester pratinjau ditangani di sini,
     sebelum penangan bawaan menganggapnya nama semester. */
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el || el.id !== 'previewRecord') return;
    if (el.value === '__lima__') {
      ev.stopPropagation();
      try {
        ui.previewSemua = false;
        ui.previewLima = true;
        renderPreview();
      } catch (e) {}
    } else {
      ui.previewLima = false;
    }
  }, true);

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#btnPrintBar') && ui.previewLima) {
      ev.preventDefault(); ev.stopPropagation();
      try {
        var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
        var root = document.getElementById('printRoot');
        if (!s || !root) return;
        root.innerHTML = halamanSiswaN(s, 5).join('');
        fitPages(root);
        setTimeout(function () { window.print(); }, 120);
      } catch (e) {}
      return;
    }
    if (t.closest('#recPick [data-buka]')) ui.previewLima = false;
  }, true);

  /* ---------------- kejadian (klik, ubah, ketik) ---------------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var b;
    if ((b = t.closest('#btnTglSemua'))) { terapkan(); return; }
    if ((b = t.closest('[data-tgl-ubah]'))) {
      editKey = b.getAttribute('data-tgl-ubah');
      renderTanggalCetak();
      var inp = document.getElementById('tglEditInput');
      if (inp) { try { inp.focus(); inp.select(); } catch (e) {} }
      return;
    }
    if ((b = t.closest('[data-tgl-batal]'))) {
      editKey = null;
      renderTanggalCetak();
      return;
    }
    if ((b = t.closest('[data-tgl-simpan]'))) {
      var k = b.getAttribute('data-tgl-simpan');
      var inp2 = document.getElementById('tglEditInput');
      var teks = String(inp2 ? inp2.value : '').trim();
      if (!teks) { try { toast('Isi dulu tempat & tanggal rapor.', 'err'); } catch (e) {} return; }
      if (setShared(k, teks, { confirm: true })) { editKey = null; renderTanggalCetak(); }
      return;
    }
    if ((b = t.closest('[data-tgl-kosong]'))) {
      var k2 = b.getAttribute('data-tgl-kosong');
      if (setShared(k2, '', { confirm: true })) { editKey = null; renderTanggalCetak(); }
      return;
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter' && ev.target && ev.target.id === 'tglEditInput') {
      var btn = document.querySelector('[data-tgl-simpan]');
      if (btn) { try { ev.preventDefault(); } catch (e) {} btn.click(); }
    }
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    if (el.getAttribute('data-rec') === 'ttdTeks') {
      try {
        var s = typeof activeSiswa === 'function' ? activeSiswa() : null;
        if (!s || !s.aktif) return;
        setShared(s.aktif, el.value, { noForm: true });
      } catch (e) {}
      return;
    }
    var capKey = el.getAttribute('data-cap');
    if (capKey) {
      try {
        var s2 = typeof activeSiswa === 'function' ? activeSiswa() : null;
        var r2 = s2 && s2.records && s2.records[s2.aktif];
        if (!r2) return;
        var kunci = kunciCapaianUmum(r2.kelas, r2.semester);
        var pakai = ubahCapaian(kunci, capKey, el.value);
        try { renderNilaiEditor(); } catch (e) {}
        try { renderCapaianUmum(); } catch (e) {}
        try { schedulePreview(); } catch (e) {}
        if (pakai) toast('Capaian disimpan untuk semua siswa kelas ' + (r2.kelas || '-') + ' semester ' + r2.semester + '.', 'ok');
        else toast('Isian dikosongkan. Semua siswa memakai capaian bersama.', 'ok');
      } catch (e) {}
      return;
    }
    if (el.id === 'previewRecord' || el.id === 'previewStudent') {
      setTimeout(function () { info(); renderTanggalCetak(); }, 200);
    }
  });

  /* ---------------- ikut setiap renderAll ---------------- */
  var asliRenderAll = window.renderAll;
  window.renderAll = function () {
    var out = asliRenderAll ? asliRenderAll.apply(this, arguments) : undefined;
    try {
      var ubah = pastikanBagikan();
      pasangOpsiCetak();
      perbaruiTeksPanel();
      renderTanggalCetak();
      pasang();
      info();
      var hc = document.getElementById('capaianBawaanInfo');
      if (hc) hc.textContent = 'Kolom Capaian terisi dari capaian bersama. Mengubah teks di sini langsung menyimpan capaian untuk semua siswa di kelas dan semester ini, jadi semua rapor memakai kalimat yang sama.';
      if (ubah) {
        try { renderRecPick(); } catch (e) {}
        try { renderRecForm(); } catch (e) {}
        try { schedulePreview(); } catch (e) {}
      }
    } catch (e) {}
    return out;
  };

  function mulai() {
    pasang();
    pasangOpsiCetak();
    perbaruiTeksPanel();
    renderTanggalCetak();
    info();
    try {
      var pk = document.getElementById('recPick');
      if (pk && !pk.__tglAmat && window.MutationObserver) {
        pk.__tglAmat = 1;
        new MutationObserver(function () { setTimeout(function () { info(); }, 60); }).observe(pk, { childList: true, subtree: true });
      }
    } catch (e) {}
    setTimeout(function () { try { renderTanggalCetak(); info(); } catch (e) {} }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai);
  else mulai();
})();
