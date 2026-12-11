/* ==== v6 tail (dimuat SETELAH rapor-patch.js v4 dan rapor-patch-v5tail.js v5):
   1. Isi tab KKM dipulihkan (sebelumnya ikut terhapus saat draf dikosongkan).
   2. Baris semester + tahun di tab Capaian dipulihkan, mengikuti baris tahun
      di tab Daftar Nilai.
   3. Rumus kolom E (Kelas) di Daftar Nilai diperbaiki: dulu menunjuk ke
      'Data Siswa'!E (No Rapor), sekarang menunjuk ke 'Data Siswa'!F (Kelas).
   4. Tab Nilai 6 Semester dikosongkan isi siswanya, tapi kerangka dan
      baris tahunnya dipertahankan, supaya tidak ada data lama yang bocor.
   5. Tab Data Siswa: 400 baris kerangka disiapkan, rumus-rumus di
      tab Daftar Nilai dan Nilai 6 Semester menunjuk ke sana.
   Memuat ulang unduhan dengan __unduhLama (lantai lama), tidak menimpa
   isi apa pun di aplikasi/server. ==== */
const __unduhLamaV5 = window.unduhDraft;
const JML_BARIS_KERANGKA_V6 = 400;

function __v6IsiKKM(ws, paket, mapel) {
  if (!ws) return;
  const rec = (typeof activeRec === 'function') ? (activeRec() || {}) : {};
  const kc = (PAKET[paket] || {}).kkm;
  const isiKkm = m => (rec.kkm && rec.kkm[m.key] != null && rec.kkm[m.key] !== '') ? rec.kkm[m.key] : kc;
  // baris 1: judul sudah ada; baris 2: kepala; baris 3..: mapel + KKM
  ws['A2'] = { t: 's', v: 'Mata Pelajaran' };
  ws['B2'] = { t: 's', v: 'KKM' };
  mapel.forEach((m, i) => {
    const r = 3 + i;
    ws['A' + r] = { t: 's', v: m.nama };
    const v = isiKkm(m);
    ws['B' + r] = (typeof v === 'number') ? { t: 'n', v } : { t: 's', v: String(v == null ? '' : v) };
  });
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 1 + mapel.length, c: 1 } });
}

function __v6IsiCapaian(ws, paket, mapel, jmlSem, thDasar, kelasDasar) {
  if (!ws) return;
  const label = (typeof PAKET_LABEL !== 'undefined' && PAKET_LABEL[paket]) || paket;
  ws['A1'] = { t: 's', v: 'CAPAIAN KOMPETENSI — ' + label };
  ws['A2'] = { t: 's', v: 'Isi satu kalimat capaian per mata pelajaran. Kalimat yang sama dipakai semua siswa pada semester dan tahun pelajaran di baris itu. Kolom 1 = semester, kolom 2 = tahun pelajaran. Jangan ubah baris judul. Baris tahun mengikuti baris tahun di tab Daftar Nilai.' };
  ws['A3'] = { t: 's', v: 'Semester' };
  ws['B3'] = { t: 's', v: 'Tahun Pelajaran' };
  mapel.forEach((m, i) => { ws[XLSX.utils.encode_cell({ r: 2, c: 2 + i })] = { t: 's', v: m.nama }; });
  for (let k = 1; k <= jmlSem; k++) {
    const langkah = Math.floor((k - 1) / 2);
    const th = tahunTambah(thDasar, langkah);
    const sem = (k % 2 === 1) ? 'Ganjil' : 'Genap';
    const kelas = kelasKe(paket, kelasDasar, langkah);
    const r = 3 + k; // 0-based: baris 4 di sheet
    const rowIdx = 3 + (k - 1); // 0-based row index of data
    ws[XLSX.utils.encode_cell({ r: rowIdx, c: 0 })] = { t: 's', v: sem };
    ws[XLSX.utils.encode_cell({ r: rowIdx, c: 1 })] = { t: 's', v: th };
    // formula mengikuti baris tahun di Daftar Nilai: ='Daftar Nilai'!F5, G5, ...
    // baris tahun di Daftar Nilai ada di baris 5 (indeks 4 0-based), kolom mulai F (indeks 5)
    const kolTahun = XLSX.utils.encode_col(5 + (k - 1));
    ws[XLSX.utils.encode_cell({ r: rowIdx, c: 1 })] = { t: 's', f: "'Daftar Nilai'!" + kolTahun + '5', v: th };
    mapel.forEach((m, i) => {
      let teks = '';
      try { teks = capaianUmum(paket, m.key, kelas, sem) || ''; } catch (e) { teks = ''; }
      const sel = ws[XLSX.utils.encode_cell({ r: rowIdx, c: 2 + i })];
      if (sel && sel.v != null && String(sel.v).trim() !== '') teks = sel.v;
      ws[XLSX.utils.encode_cell({ r: rowIdx, c: 2 + i })] = { t: 's', v: teks };
    });
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 3 + jmlSem - 1, c: 1 + mapel.length } });
  if (ws['!autofilter']) {
    ws['!autofilter'] = { ref: 'A3:' + XLSX.utils.encode_col(1 + mapel.length) + (3 + jmlSem) };
  }
}

function __v6KerangkaDataSiswa(ws, jumlahBaris, tingkatan) {
  if (!ws) return;
  let range;
  try { range = XLSX.utils.decode_range(ws['!ref']); } catch (e) { return; }
  const head = ['No', 'NISN', 'NIPD', 'Nama', 'No Rapor', 'Kelas', 'Tingkatan', 'L/P',
    'Tempat Lahir', 'Tanggal Lahir', 'Agama', 'Anak Ke', 'Alamat', 'Telepon',
    'Nama Ayah', 'Pekerjaan Ayah', 'Nama Ibu', 'Pekerjaan Ibu',
    'Nama Wali', 'Pekerjaan Wali', 'Diterima di Kelas', 'Tanggal Diterima', 'Diterima Sebagai'];
  head.forEach((h, c) => { ws[XLSX.utils.encode_cell({ r: 3, c })] = { t: 's', v: h }; });
  for (let i = 0; i < jumlahBaris; i++) {
    const r = 4 + i; // 0-based
    ws[XLSX.utils.encode_cell({ r, c: 0 })] = { t: 'n', v: i + 1 };
    for (let c = 1; c < head.length; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (cell && cell.v != null && String(cell.v).trim() !== '' && c !== 6) { /* isi lama dibuang di luar */ }
      delete ws[XLSX.utils.encode_cell({ r, c })];
    }
    if (tingkatan) ws[XLSX.utils.encode_cell({ r, c: 6 })] = { t: 's', v: String(tingkatan) };
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: 3 + jumlahBaris, c: head.length - 1 } });
}

function __v6TautkanUlang(ws, jumlahBaris, kolomMap) {
  if (!ws) return;
  for (let i = 0; i < jumlahBaris; i++) {
    const r = 8 + i; // 1-based row di sheet nilai (baris data mulai 8)
    const src = 5 + i;
    kolomMap.forEach(p => {
      ws[p[0] + r] = { t: 's', f: "'Data Siswa'!" + p[1] + src, v: '' };
    });
  }
}

const __unduhBaru6 = function unduhDraft() {
  if (!xlsxSiap()) { toast('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.', 'err'); return; }
  const paket = paketAktifApp();
  const mapel = daftarMapel(paket);
  const tahun = tahunSekarang();
  const jmlSem = jumlahSemesterDraf();
  let wbTertangkap = null;
  const writeAsli = XLSX.write;
  const writeFileAsli = XLSX.writeFile;
  // Tangkap objek workbook dari versi sebelumnya (v5 menulis lewat
  // XLSX.write lalu mewarnai; bytes kosong sengaja dikembalikan supaya
  // v5 berhenti di jalur writeFile dan tidak mengunduh dua kali).
  XLSX.write = function (wb) { wbTertangkap = wb; return new Uint8Array(0); };
  XLSX.writeFile = function (wb) { wbTertangkap = wb; };
  try { __unduhLamaV5(); } catch (e) { /* lanjut dengan workbook tertangkap */ } finally { XLSX.write = writeAsli; XLSX.writeFile = writeFileAsli; }
  if (!wbTertangkap) return;
  const wb = wbTertangkap;

  // --- Tab KKM: pulihkan isi (judul + kepala + baris per mapel)
  __v6IsiKKM(wb.Sheets[SHEET.kkm], paket, mapel);

  // --- Tab Capaian: pulihkan baris semester + tahun mengikuti baris tahun Daftar Nilai
  const kelasDasar = ((PAKET[paket] || {}).kelasList || ['X'])[0];
  __v6IsiCapaian(wb.Sheets[SHEET.capaian], paket, mapel, jmlSem, tahun, kelasDasar);

  // --- Tab Data Siswa: kerangka 400 baris kosong (No terisi, sisanya kosong)
  __v6KerangkaDataSiswa(wb.Sheets[SHEET.siswa], JML_BARIS_KERANGKA_V6, (PAKET[paket] || {}).tingkatan);

  // --- Tab Daftar Nilai: perbaiki rumus kolom E (Kelas) -> Data Siswa!F
  __v6TautkanUlang(wb.Sheets[SHEET.nilai], JML_BARIS_KERANGKA_V6, [['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'F']]);

  // --- Tab Nilai 6 Semester: perbaiki rumus kolom E juga, dan kosongkan
  //     isi siswa lama (sisakan kerangka judul + baris tahun).
  const wsN6 = wb.Sheets[SHEET.nilai6];
  if (wsN6) {
    __v6TautkanUlang(wsN6, JML_BARIS_KERANGKA_V6, [['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'F']]);
    // hapus nilai siswa lama mulai baris data (ke-8 di sheet = ■ndice 7)
    try {
      const range = XLSX.utils.decode_range(wsN6['!ref']);
      for (let R = 7; R <= range.e.r; R++) {
        for (let C = 5; C <= range.e.c; C++) {
          delete wsN6[XLSX.utils.encode_cell({ r: R, c: C })];
        }
      }
      // pastikan ref menjangkau 400 baris kerangka agar rumus tetap ada
      const eBaru = Math.max(range.e.r, 7 + JML_BARIS_KERANGKA_V6);
      wsN6['!ref'] = XLSX.utils.encode_range({ s: range.s, e: { r: eBaru, c: range.e.c } });
      if (wsN6['!autofilter']) {
        wsN6['!autofilter'] = { ref: 'A7:' + XLSX.utils.encode_col(range.e.c) + (8 + JML_BARIS_KERANGKA_V6 - 1) };
      }
    } catch (e) {}
    // teks penjelasan di baris 3 diperbaiki (tidak lagi menyebut Tahun Awal)
    Object.keys(wsN6).forEach(alamat => {
      const sel = wsN6[alamat];
      if (!sel || typeof sel.v !== 'string') return;
      if (sel.v.indexOf('Tahun Awal') >= 0) {
        sel.v = sel.v.split('Tahun Awal').join('baris tahun');
      }
    });
  }

  // --- Petunjuk: sesuaikan kalimat tentang KKM dan Capaian
  const wsPetunjuk = wb.Sheets[SHEET.petunjuk];
  if (wsPetunjuk) {
    Object.keys(wsPetunjuk).forEach(alamat => {
      const sel = wsPetunjuk[alamat];
      if (!sel || typeof sel.v !== 'string') return;
      sel.v = sel.v
        .split('Tab "KKM" — ubah KKM mata pelajaran bila perlu.')
        .join('Tab "KKM" — isi KKM sudah terisi dari aplikasi. Ubah bila perlu; saat Excel diunggah, KKM ini dipakai rapor.')
        .split('Tab "Capaian" — satu baris per semester: kolom 1 semester, kolom 2 tahun pelajaran, lalu satu kolom per mata pelajaran. Satu kalimat itu dipakai semua siswa pada semester dan tahun itu.')
        .join('Tab "Capaian" — satu baris per semester: kolom 1 semester, kolom 2 tahun pelajaran (mengikuti baris tahun di tab Daftar Nilai), lalu satu kolom per mata pelajaran. Satu kalimat itu dipakai semua siswa pada semester dan tahun itu.')
        .split('Tahun awal bisa diubah manual di kolom "Tahun Awal" pada baris siswa.')
        .join('Tahun bisa diubah manual di baris tahun di atas kolom nilai pada tab Daftar Nilai dan Nilai 6 Semester. Kolom Tahun Awal per siswa sudah tidak ada.');
    });
  }

  const namaBerkas = 'draft-rapor-' + paket + '-' + String(tahun).replace('/', '-') + '.xlsx';
  try {
    const bytesX = __warnaiBaru(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }), mapel, jmlSem, SHEET.nilai, 5);
    const blobX = new Blob([bytesX], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const aEl = document.createElement('a');
    aEl.href = URL.createObjectURL(blobX); aEl.download = namaBerkas; aEl.click(); URL.revokeObjectURL(aEl.href);
  } catch (e) { XLSX.writeFile(wb, namaBerkas); }
  toast('Draf kosong diunduh: Data Siswa, Daftar Nilai (1 siswa 1 baris), Nilai ' + jmlSem + ' Semester, Capaian (tahun mengikuti tab Daftar Nilai), dan KKM (sudah terisi) siap diisi sendiri.', 'ok');
};
window.unduhDraft = __unduhBaru6;

/* Saat unggah: ingat baris tahun dari tab nilai, lalu pakai untuk
   mengisi kolom Tahun Pelajaran di tab Capaian. Ini penting bila
   aplikasi Excel di HP tidak menghitung ulang rumus ='Daftar Nilai'!F5,
   sehingga nilai tersimpan di kolom tahun capaian masih tahun lama. */
let __v6TahunBaris = [];
function __v6AmbilTahunBaris(rows) {
  try {
    const salin = rows || [];
    const hIdx = salin.findIndex(r => r && norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
    if (hIdx < 0) return;
    const mapelSini = daftarMapel(paketAktifApp());
    let jmlSini = jumlahSemesterDraf();
    for (let r = 0; r < hIdx; r++) {
      const sel = salin[r] || [];
      for (let i = 0; i < sel.length - 1; i++) {
        if (/^jumlahsemester/.test(norm(sel[i]))) {
          const n = parseInt(String(sel[i + 1] || '').replace(/\D/g, ''), 10);
          if (n === 6 || n === 12) jmlSini = n;
        }
      }
    }
    const kolomSini = kolomNilai6(salin, hIdx, mapelSini, jmlSini);
    if (!kolomSini.length) return;
    for (let r = hIdx - 1; r >= Math.max(0, hIdx - 4); r--) {
      const sel = salin[r] || [];
      let cocok = 0;
      const terlihat = {};
      kolomSini.forEach(kol => {
        if (terlihat[kol.k]) return;
        if (/^\d{4}\s*\/\s*\d{4}$/.test(String(sel[kol.i] == null ? '' : sel[kol.i]).trim())) { cocok++; terlihat[kol.k] = true; }
      });
      if (cocok >= 2) {
        const calon = [];
        kolomSini.forEach(kol => {
          if (calon[kol.k] !== undefined) return;
          const m = String(sel[kol.i] == null ? '' : sel[kol.i]).trim().match(/^(\d{4})\s*\/\s*(\d{4})$/);
          if (m) calon[kol.k] = m[1] + '/' + m[2];
        });
        if (calon[1]) { __v6TahunBaris = calon; break; }
      }
    }
  } catch (e) {}
}
const __impor6LamaV5 = window.imporNilai6Sheet;
const __impor6Baru6 = function imporNilai6Sheet(rows, hasil) { __v6AmbilTahunBaris(rows); return __impor6LamaV5(rows, hasil); };
window.imporNilai6Sheet = __impor6Baru6;
const __imporNilaiLamaV5 = window.imporNilaiSheet;
const __imporNilaiBaru6 = function imporNilaiSheet(rows, hasil) { __v6AmbilTahunBaris(rows); return __imporNilaiLamaV5(rows, hasil); };
window.imporNilaiSheet = __imporNilaiBaru6;
const __imporCapLama = window.imporCapaianSheet;
const __imporCapBaru6 = function imporCapaianSheet(rows, hasil) {
  const tb = __v6TahunBaris;
  try {
    if (tb && tb[1]) {
      const hIdx = (rows || []).findIndex(r => r && norm(r[0]) === 'semester' && r.some(c => norm(c) === 'tahunpelajaran'));
      if (hIdx >= 0) {
        const head = (rows[hIdx] || []).map(norm);
        const cTahun = head.indexOf('tahunpelajaran');
        if (cTahun >= 0) {
          let pos = 0;
          for (let r = hIdx + 1; r < rows.length; r++) {
            const row = rows[r];
            if (!row) continue;
            const sem = /genap/i.test(String(row[0] || '')) ? 'Genap' : (/ganjil/i.test(String(row[0] || '')) ? 'Ganjil' : '');
            if (!sem) continue;
            pos++;
            const cocokParitas = (pos % 2 === 1 && sem === 'Ganjil') || (pos % 2 === 0 && sem === 'Genap');
            if (cocokParitas && tb[pos]) row[cTahun] = tb[pos];
          }
        }
      }
    }
  } catch (e) {}
  __v6TahunBaris = [];
  return __imporCapLama(rows, hasil);
};
window.imporCapaianSheet = __imporCapBaru6;
