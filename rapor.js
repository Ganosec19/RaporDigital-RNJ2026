/* =========================================================
   RENDER HALAMAN RAPOR (5 halaman per siswa, A4)
   1. Sampul   2. Identitas Sekolah   3. Keterangan Diri
   4. Lembar Isi   5. Ekstrakurikuler & tanda tangan
   ========================================================= */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function nz(v, fallback) {
  const s = String(v == null ? '' : v).trim();
  return s === '' ? (fallback == null ? '' : fallback) : s;
}

function logoImg(src, alt) {
  return src ? '<img src="' + esc(src) + '" alt="' + esc(alt || '') + '">' : '';
}

/* Logo sekolah hanya tampil bila sudah diunggah di menu Desain.
   Sebelum itu, tampil kotak tulisan "LOGO SEKOLAH". */
function logoAtauKotak(school, teks) {
  var src = String((school && school.logo) || '').trim();
  return logoImg(src, 'Logo sekolah') ||
    '<span class="logo-ph">' + esc(teks || 'LOGO SEKOLAH') + '</span>';
}

/* Tempat & tanggal: ditulis manual; kosong = kotak titik-titik */
function teksTanggal(rec, school) {
  const manual = String((rec && rec.ttdTeks) || '').trim();
  if (manual) return esc(manual);
  if (rec && rec.tanggal) {
    const t = String(rec.tempat || '').trim();
    return esc((t ? t + ', ' : '') + tanggalIndo(rec.tanggal));
  }
  if (school && school.tempatTtd) return esc(school.tempatTtd);
  return '<span class="tgl-ph">&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;, &hellip;&hellip;&hellip;&hellip;&hellip;&hellip;&hellip;</span>';
}

/* Nama & NIP wali kelas: ikut tahun pelajaran bila diisi, kalau tidak pakai data umum */
function waliRapor(school, rec) {
  const peta = (school && school.waliKelasTahun) || {};
  const isi = (rec && rec.tahun && peta[rec.tahun]) || {};
  return {
    nama: String(isi.nama || (school && school.waliKelas) || 'NAMA WALI KELAS'),
    nip: String(isi.nip || (school && school.nipWali) || '-'),
  };
}

/* Alamat ringkas untuk header rapor (bukan alamat lengkap seperti cover) */
function alamatHeaderRapor(school) {
  const singkat = String((school && school.alamatHeader) || '').trim();
  if (singkat) return singkat.replace(/\s*\n\s*/g, ', ');
  return String((school && school.alamat) || '')
    .replace(/\s*\n\s*/g, ', ')
    .replace(/\s*,?\s*RT\.?\s*\d+\s*\/\s*RW\.?\s*\d+\s*,?/i, ',')
    .replace(/\s*Kecamatan\s+/i, ' ')
    .replace(/\s*Provinsi\s+/i, ' ')
    .replace(/,\s*,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/* Tingkatan pada header: tingkatan setara PKBM (1..6), bukan kelas.
   Contoh: kelas X/XI -> 5 (Mahir 1), kelas XII -> 6 (Mahir 2). */
function tingkatanCetak(rec, c) {
  const kelas = String((rec && rec.kelas) || '').trim();
  const otomatis = tingkatanSetara(kelas);
  if (rec && rec.tingkatanManual) {
    return String(rec.tingkatan || '').trim() || otomatis || '-';
  }
  return otomatis || String((rec && rec.tingkatan) || '').trim() || (c && c.tingkatan) || '-';
}

/* Tanda tangan & stempel: gambar tempelan di ruang tanda tangan */
function ttdGambar(school, jenis, rec) {
  let src = '';
  let size = 0;
  if (jenis === 'ttdGuru') {
    const peta = (school && school.ttdGuruTahun) || {};
    const perTahun = rec && rec.tahun ? peta[rec.tahun] : null;
    src = String((perTahun && perTahun.src) || (school && school.ttdGuru) || '').trim();
    size = Number((perTahun && perTahun.size) || (school && school.ttdGuruSize)) || 16;
  } else {
    src = String((school && school[jenis]) || '').trim();
    const ukuranKey = jenis === 'ttdKepala' ? 'ttdKepalaSize' : 'stempelSize';
    const bawaan = jenis === 'stempel' ? 32 : 16;
    size = Number(school[ukuranKey]) || bawaan;
  }
  if (!src) return '';
  const cls = jenis === 'stempel' ? 'stempel-img' : 'ttd-img';
  return '<img class="' + cls + '" src="' + esc(src) + '" alt="" style="height:' + size + 'mm">';
}

function watermark(school) {
  if (!school.watermark) return '';
  const size = Number(school.watermarkSize) || 150;
  const op = (Number(school.watermarkOpacity) || 10) / 100;
  return '<div class="watermark" style="--wm-size:' + size + 'mm;--wm-opacity:' + op + '">' +
    '<img src="' + esc(school.watermark) + '" alt=""></div>';
}

/* baris label : isi dengan garis titik-titik */
function barisIsi(label, nilaiHtml, kelas) {
  return '<div class="isi-row' + (kelas ? ' ' + kelas : '') + '">' +
    '<div class="k">' + esc(label) + '</div>' +
    '<div class="t">:</div>' +
    '<div class="v">' + nilaiHtml + '</div>' +
  '</div>';
}

function nilaiBaris(teks) {
  const lines = String(teks == null ? '' : teks).split('\n');
  return lines.map(l => '<span class="ln">' + (l.trim() === '' ? '&nbsp;' : esc(l)) + '</span>').join('');
}

/* ---------------- HALAMAN 1 : SAMPUL ---------------- */
function halamanSampul(siswa, rec, school, paket) {
  const c = PAKET[paket] || PAKET.A;
  return '' +
  /* Sampul tanpa watermark: logo sekolah sudah ada di tengah sampul. */
  '<div class="page cover">' +
    '<div class="page-inner">' +
      '<table class="ident-head">' +
        '<tr class="hd"><th>No Rapor</th><th>Nomor Pokok Sekolah Nasional</th></tr>' +
        '<tr><td>' + esc(nz(siswa.noRapor, '-')) + '</td><td>' + esc(nz(school.npsn, '-')) + '</td></tr>' +
      '</table>' +

      '<div class="cover-logo">' + logoAtauKotak(school) + '</div>' +

      '<div class="cover-title">' +
        '<div>LAPORAN HASIL BELAJAR PESERTA DIDIK</div>' +
        '<div>' + esc(c.judul) + '</div>' +
      '</div>' +

      '<div class="cover-lbl">NAMA PESERTA DIDIK</div>' +
      '<div class="cover-val">' + esc(nz(siswa.nama, 'NAMA PESERTA DIDIK')) + '</div>' +

      '<div class="cover-lbl">NIPD / NISN</div>' +
      '<div class="cover-val nipd"><span>' + esc(nz(siswa.nipd, '-')) + '</span>' +
        '<span class="slash">/</span><span>' + esc(nz(siswa.nisn, '-')) + '</span></div>' +

      '<div class="cover-foot">' +
        '<div class="cf-nama">' + esc(nz(school.namaSekolah, 'NAMA SATUAN PENDIDIKAN')) + '</div>' +
        '<div class="cf-npsn">NPSN ' + esc(nz(school.npsn, '-')) + '</div>' +
        String(nz(school.alamat, '')).split('\n').map(l => '<div class="cf-line">' + esc(l) + '</div>').join('') +
      '</div>' +
    '</div>' +
  '</div>';
}

/* ---------------- HALAMAN 2 : IDENTITAS SEKOLAH ---------------- */
function halamanIdentitasSekolah(siswa, rec, school, paket) {
  return '' +
  '<div class="page">' + watermark(school) +
    '<div class="page-inner">' +
      '<div class="bar"></div>' +
      '<h3 class="judul-hal tinggi">IDENTITAS SEKOLAH</h3>' +
      '<div class="isi-list">' +
        barisIsi('Nama Satuan Pendidikan', nilaiBaris(school.namaSekolah)) +
        barisIsi('NPSN', nilaiBaris(school.npsn)) +
        barisIsi('Alamat', nilaiBaris(school.alamat)) +
        barisIsi('Kode Pos', nilaiBaris(school.kodePos)) +
        barisIsi('Website', nilaiBaris(school.website)) +
        barisIsi('email', nilaiBaris(school.email)) +
        barisIsi('Telepon', nilaiBaris(school.telepon)) +
      '</div>' +
      '<div class="bar bawah"></div>' +
    '</div>' +
  '</div>';
}

/* ---------------- HALAMAN 3 : KETERANGAN DIRI ---------------- */
function teksDiterima(siswa) {
  const kelas = String(siswa.diterimaKelas || '').trim();
  const tgl = tanggalIndo(siswa.diterimaTanggal);
  const sebagai = String(siswa.diterimaSebagai || '').trim();
  const bagian = [];
  if (kelas) bagian.push(kelas);
  if (tgl) bagian.push('pada tanggal ' + tgl);
  if (sebagai) bagian.push('sebagai ' + sebagai);
  return bagian.join(' ') || '-';
}

function halamanKeteranganDiri(siswa, rec, school, paket) {
  const tglTtd = teksTanggal(rec, school);
  return '' +
  '<div class="page">' + watermark(school) +
    '<div class="page-inner">' +
      '<h3 class="judul-hal">KETERANGAN DIRI TENTANG PESERTA DIDIK</h3>' +
      '<div class="isi-list">' +
        barisIsi('Nama Peserta Didik', nilaiBaris(siswa.nama)) +
        barisIsi('Nomor Induk Peserta Didik', nilaiBaris(siswa.nipd)) +
        barisIsi('NISN', nilaiBaris(siswa.nisn)) +
        barisIsi('Tempat Lahir', nilaiBaris(siswa.tempatLahir)) +
        barisIsi('Tanggal Lahir', nilaiBaris(tanggalIndo(siswa.tanggalLahir))) +
        barisIsi('Jenis Kelamin', nilaiBaris(siswa.jenisKelamin)) +
        barisIsi('Agama', nilaiBaris(siswa.agama)) +
        barisIsi('Anak Ke', nilaiBaris(siswa.anakKe)) +
        barisIsi('Alamat Peserta Didik', nilaiBaris(siswa.alamat)) +
        barisIsi('Telepon', nilaiBaris(siswa.telepon)) +
        barisIsi('Diterima di sekolah ini di Kelas', nilaiBaris(teksDiterima(siswa))) +
        barisIsi('Nama Orang Tua', nilaiBaris('a. Ayah : ' + nz(siswa.ayah, '-') + '\n' + 'b. Ibu  : ' + nz(siswa.ibu, '-'))) +
        barisIsi('Pekerjaan Orang Tua', nilaiBaris('a. Ayah : ' + nz(siswa.pekerjaanAyah, '-') + '\n' + 'b. Ibu  : ' + nz(siswa.pekerjaanIbu, '-'))) +
        barisIsi('Nama Wali Peserta Didik', nilaiBaris(siswa.wali)) +
        barisIsi('Pekerjaan Wali Peserta Didik', nilaiBaris(siswa.pekerjaanWali)) +
      '</div>' +

      '<div class="diri-bawah">' +
        '<div class="foto-pas">' + (siswa.foto ? '<img src="' + esc(siswa.foto) + '" alt="Foto peserta didik">' : 'PAS<br>3X4') + '</div>' +
        '<div class="ttd-kanan">' +
          '<div class="tgl">' + tglTtd + '</div>' +
          '<div>Kepala Sekolah,</div>' +
          '<div class="ruang">' + ttdGambar(school, 'ttdKepala') + ttdGambar(school, 'stempel') + '</div>' +
          '<div class="nm">' + esc(nz(school.kepalaSekolah, 'NAMA KEPALA SEKOLAH')) + '</div>' +
          '<div class="nip">Nip: ' + esc(nz(school.nipKepala, '-')) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

/* ---------------- HALAMAN 4 : LEMBAR ISI ---------------- */
function halamanLembarIsi(siswa, rec, school, paket) {
  const c = PAKET[paket] || PAKET.A;
  const kkmDef = c.kkm;
  const baris = (no, mapel) => {
    const nilai = rec.nilai && rec.nilai[mapel.key] != null ? rec.nilai[mapel.key] : '';
    const kkm = (rec.kkm && rec.kkm[mapel.key] != null && rec.kkm[mapel.key] !== '') ? rec.kkm[mapel.key] : kkmDef;
    /* Isian siswa, lalu capaian bersama, lalu capaian bawaan sekolah. */
    const cap = capaianPakai(paket, rec, mapel.key);
    return '<tr>' +
      '<td class="no">' + (no == null ? '' : no) + '</td>' +
      '<td class="mapel">' + esc(mapel.nama) + '</td>' +
      '<td class="kkm">' + esc(kkm) + '</td>' +
      '<td class="nil">' + esc(nilai) + '</td>' +
      '<td class="cap">' + esc(cap) + '</td>' +
    '</tr>';
  };

  const rows = [];
  rows.push('<tr class="grup"><td colspan="5">Kelompok Mata Pelajaran Umum</td></tr>');
  c.umum.forEach(([key, nama], i) => rows.push(baris(i + 1, { key, nama })));
  if (c.pilihanGroup) {
    rows.push('<tr class="grup"><td colspan="5">' + esc(c.pilihanGroup.judul) + '</td></tr>');
    c.pilihanGroup.items.forEach(([key, nama], i) => rows.push(baris(i + 1, { key, nama })));
  }
  rows.push('<tr class="grup"><td colspan="5">Kelompok Khusus</td></tr>');
  c.khusus.forEach(([key, nama], i) => rows.push(baris(i + 1, { key, nama })));

  const jumlahBaris = c.umum.length + (c.pilihanGroup ? c.pilihanGroup.items.length : 0) + c.khusus.length;
  const padat = jumlahBaris > 10 ? ' padat' : '';

  return '' +
  '<div class="page">' + watermark(school) +
    '<div class="page-inner">' +
      '<div class="lid-head">' +
        '<table class="lid-id">' +
          '<colgroup><col class="c-k"><col class="c-t"><col class="c-v"><col class="c-k2"><col class="c-t"><col class="c-v2"></colgroup>' +
          '<tr><td class="k">Nama Satuan Pendidikan</td><td class="t">:</td><td class="v">' + esc(nz(school.namaSekolah, '-')) + '</td>' +
              '<td class="k2">Kelas</td><td class="t">:</td><td class="v2">' + esc(nz(rec.kelas, siswa.diterimaKelas || '-')) + '</td></tr>' +
          '<tr><td class="k" rowspan="2">Alamat</td><td class="t" rowspan="2">:</td>' +
              '<td class="v" rowspan="2"><span class="lid-alamat">' + esc(alamatHeaderRapor(school)) + '</span></td>' +
              '<td class="k2">Semester</td><td class="t">:</td><td class="v2">' + esc(nz(rec.semester, '-')) + '</td></tr>' +
          '<tr><td class="k2">Tingkatan</td><td class="t">:</td><td class="v2">' + esc(tingkatanCetak(rec, c)) + '</td></tr>' +
          '<tr><td class="k">Nama Peserta Didik</td><td class="t">:</td><td class="v">' + esc(nz(siswa.nama, '-')) + '</td>' +
              '<td class="k2">Tahun Pelajaran</td><td class="t">:</td><td class="v2">' + esc(nz(rec.tahun, '-')) + '</td></tr>' +
          '<tr><td class="k">Nomor Induk Siswa/NISN</td><td class="t">:</td><td class="v">' +
              esc(nz(siswa.nipd, '-')) + ' / ' + esc(nz(siswa.nisn, '-')) + '</td><td colspan="3"></td></tr>' +
        '</table>' +
      '</div>' +

      '<h4 class="bagian">A. Lembar Isi Mata Pelajaran</h4>' +
      '<div class="nilai-wrap"><table class="nilai' + padat + '">' +
        '<thead><tr>' +
          '<th class="no">No</th>' +
          '<th class="mapel">Mata Pelajaran/Muatan<br>Pemberdayaan dan<br>Keterampilan</th>' +
          '<th class="kkm">KKM</th>' +
          '<th class="nil">Nilai<br>Akhir</th>' +
          '<th class="cap">Capaian Kompetensi</th>' +
        '</tr></thead>' +
        '<tbody>' + rows.join('') + '</tbody>' +
      '</table></div>' +
    '</div>' +
  '</div>';
}

/* ---------------- HALAMAN 5 : EKSTRAKURIKULER & TTD ---------------- */
function halamanEkstrakurikuler(siswa, rec, school, paket) {
  const ekskul = (rec.ekskul || []).filter(e => (e.nama || '').trim() !== '');
  const abs = rec.absensi || {};
  const tglTtd = teksTanggal(rec, school);

  return '' +
  '<div class="page">' + watermark(school) +
    '<div class="page-inner">' +
      '<div class="ekskul-isi">' +
      '<table class="ekskul">' +
        '<thead><tr><th class="no">No</th><th class="keg">Kegiatan Ekstrakurikuler</th><th class="pred">Predikat</th><th>Keterangan</th></tr></thead>' +
        '<tbody>' +
          (ekskul.length ? ekskul.map((e, i) =>
            '<tr><td class="no">' + (i + 1) + '</td><td class="keg">' + esc(e.nama) + '</td>' +
            '<td class="pred">' + esc(e.predikat || 'A') + '</td><td>' +
            esc(typeof keteranganEkskul === 'function' ? keteranganEkskul(e, rec) : (e.keterangan || '')) + '</td></tr>'
          ).join('') : '<tr><td class="no">&nbsp;</td><td></td><td></td><td></td></tr>') +
        '</tbody>' +
      '</table>' +

      '<div class="catatan-judul">Catatan Wali Kelas</div>' +
      '<div class="catatan-box">' + esc(nz(rec.catatan, '-')) + '</div>' +

      '<table class="hadir">' +
        '<thead><tr><th colspan="4">Ketidakhadiran</th></tr></thead>' +
        '<tbody>' +
          '<tr><td class="no">1</td><td class="lbl">Izin</td><td class="t">:</td><td class="v">' + esc(nz(abs.izin, '-')) + ' hari</td></tr>' +
          '<tr><td class="no">2</td><td class="lbl">Sakit</td><td class="t">:</td><td class="v">' + esc(nz(abs.sakit, '-')) + ' hari</td></tr>' +
          '<tr><td class="no">3</td><td class="lbl">Alpa</td><td class="t">:</td><td class="v">' + esc(nz(abs.alpa, '-')) + ' hari</td></tr>' +
        '</tbody>' +
      '</table>' +

      '<div class="ttd-baris">' +
        '<div class="ttd-ortu">' +
          '<div>Orang Tua/Wali</div>' +
          '<div class="garis"></div>' +
        '</div>' +
        '<div class="ttd-wali">' +
          '<div class="tgl">' + tglTtd + '</div>' +
          '<div>Wali Kelas,</div>' +
          '<div class="ruang">' + ttdGambar(school, 'ttdGuru', rec) + ttdGambar(school, 'stempel') + '</div>' +
          '<div class="nm">' + esc(waliRapor(school, rec).nama) + '</div>' +
          '<div class="nip">Nip: ' + esc(waliRapor(school, rec).nip) + '</div>' +
        '</div>' +
      '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

/* ---------------- RAKIT SEMUA ---------------- */
function renderRapor(siswa, rec, school) {
  const paket = siswa.paket || 'A';
  return halamanSampul(siswa, rec, school, paket) +
         halamanIdentitasSekolah(siswa, rec, school, paket) +
         halamanKeteranganDiri(siswa, rec, school, paket) +
         halamanLembarIsi(siswa, rec, school, paket) +
         halamanEkstrakurikuler(siswa, rec, school, paket);
}

/* ---------------- AUTO-FIT: isi tidak boleh meleber ---------------- */
function fitPages(root, reset) {
  const pages = root.querySelectorAll('.page');
  pages.forEach(page => {
    const inner = page.querySelector('.page-inner');
    if (!inner) return;
    if (reset !== false) inner.style.fontSize = '';
    const base = parseFloat(getComputedStyle(inner).fontSize) || 14;
    let fs = base;
    let guard = 0;
    const lebih = () => {
      let b = 0;
      for (const c of inner.children) b = Math.max(b, c.offsetTop + c.offsetHeight);
      return Math.max(b - inner.clientHeight, inner.scrollHeight - inner.clientHeight);
    };
    while (lebih() > 1 && fs > Math.min(base * 0.5, 6) && guard < 300) {
      const over = lebih();
      fs -= Math.max(0.05, Math.min(0.2, (over / Math.max(inner.clientHeight, 1)) * base * 2));
      inner.style.fontSize = fs.toFixed(2) + 'px';
      guard++;
    }
  });
}

