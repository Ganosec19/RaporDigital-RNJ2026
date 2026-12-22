/* ==== v5 tail (dimuat SETELAH rapor-patch.js v4): Tahun Awal per siswa dihapus; tahun rapor mengikuti baris tahun. ==== */
const __warnaiV4b = warnaiTabNilai;
function __warnaiV52(bytes, mapel, jmlSem, namaSheet, mulaiKolom = 6) {
  const entries = bacaZipXlsx(bytes);
  const cariEntry = n => entries.find(e => e.name === n);
  const teksEntry = n => { const e = cariEntry(n); return e ? new TextDecoder().decode(e.data) : ''; };
  const relMap = {};
  (teksEntry('xl/_rels/workbook.xml.rels').match(/<Relationship\b[^>]*>/g) || []).forEach(tag => {
    const id = (tag.match(/Id="([^"]+)"/) || [])[1];
    const tgt = (tag.match(/Target="([^"]+)"/) || [])[1];
    if (id && tgt) relMap[id] = tgt.replace(/^\/?xl\//, '');
  });
  let pathNilai = '';
  (teksEntry('xl/workbook.xml').match(/<sheet\b[^>]*>/g) || []).forEach(tag => {
    if (pathNilai) return;
    const nm = (tag.match(/name="([^"]+)"/) || [])[1];
    const rid = (tag.match(/r:id="([^"]+)"/) || [])[1];
    if (nm === namaSheet && rid && relMap[rid]) pathNilai = relMap[rid];
  });
  if (pathNilai && pathNilai.indexOf('xl/') !== 0) pathNilai = 'xl/' + pathNilai;
  const entNilai = pathNilai ? cariEntry(pathNilai) : null;
  if (!entNilai) throw new Error('tab nilai tidak ditemukan');
  const entStyles = cariEntry('xl/styles.xml');
  if (!entStyles) throw new Error('styles tidak ditemukan');

  const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2">' +
    '<font><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font>' +
    '<font><b/><sz val="11"/><color theme="1"/><name val="Calibri"/><family val="2"/></font></fonts>' +
    '<fills count="' + (2 + mapel.length) + '">' +
    '<fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    mapel.map((m, bi) => {
      const w = WARNA_MAPEL[bi % WARNA_MAPEL.length];
      return '<fill><patternFill patternType="solid"><fgColor rgb="FF' + w + '"/><bgColor rgb="FF' + w + '"/></patternFill></fill>';
    }).join('') + '</fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="' + (1 + mapel.length) + '"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>' +
    mapel.map((m, bi) => '<xf numFmtId="0" fontId="1" fillId="' + (2 + bi) + '" borderId="0" applyFill="1" applyFont="1"/>').join('') +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  const td = new TextEncoder();
  entStyles.data = td.encode(stylesXml);
  entStyles.crc = crc32Xlsx(entStyles.data);

  let xmlNilai = new TextDecoder().decode(entNilai.data);
  xmlNilai = xmlNilai.replace(/<row r="(\d+)"([^>]*)>([\s\S]*?)<\/row>/g, (utuh, rStr, rowAttrs, isiRow) => {
    const R = parseInt(rStr, 10);
    const barisJudul = (R === 4 || R === 6 || R === 7);
    const barisData = R >= 8;
    if (!barisJudul && !barisData) return utuh;
    const selArr = [];
    isiRow.replace(/<c r="([A-Z]+)(\d+)"[^>]*(?:\/>|>[\s\S]*?<\/c>)/g, sel => { selArr.push(sel); return sel; });
    if (!selArr.length && !barisData) return utuh;
    const adaKolom = new Set();
    const hasilSel = selArr.map(sel => {
      const mSel = sel.match(/^<c r="([A-Z]+)(\d+)"([^>]*)>/);
      if (!mSel) return { col: 9999, sel };
      const col = kolomIdxXlsx(mSel[1]);
      adaKolom.add(col);
      if (col < mulaiKolom) return { col, sel };
      const bi = Math.floor((col - mulaiKolom) / jmlSem);
      if (bi >= mapel.length) return { col, sel };
      const sBaru = 's="' + (1 + bi) + '"';
      const selBaru = /\bs="\d+"/.test(sel)
        ? sel.replace(/\bs="\d+"/, sBaru)
        : sel.replace(/^(<c r="[A-Z]+\d+")/, '$1 ' + sBaru);
      return { col, sel: selBaru };
    });
    if (barisData) {
      for (let bi = 0; bi < mapel.length; bi++) {
        for (let s2 = 0; s2 < jmlSem; s2++) {
          const col = mulaiKolom + bi * jmlSem + s2;
          if (!adaKolom.has(col)) {
            hasilSel.push({ col, sel: '<c r="' + indeksKolomXlsx(col) + R + '" s="' + (1 + bi) + '"/>' });
          }
        }
      }
    }
    hasilSel.sort((a, b) => a.col - b.col);
    return '<row r="' + R + '"' + rowAttrs + '>' + hasilSel.map(x => x.sel).join('') + '</row>';
  });
  entNilai.data = td.encode(xmlNilai);
  entNilai.crc = crc32Xlsx(entNilai.data);
  return tulisZipXlsx(entries);
}
const __warnaiBaru = function warnaiTabNilai(bytes, mapel, jmlSem, namaSheet, mulaiKolom = 6) {
  return mulaiKolom === 5 ? __warnaiV52(bytes, mapel, jmlSem, namaSheet, mulaiKolom) : __warnaiV4b(bytes, mapel, jmlSem, namaSheet);
};
window.warnaiTabNilai = __warnaiBaru;
function hapusKolomTahunAwalNilai6(ws) {
  if (!ws || !ws['!ref']) return;
  let range = null;
  try { range = XLSX.utils.decode_range(ws['!ref']); } catch (e) { return; }
  if (!range || range.e.c < 6) return;
  if (ws['!merges']) {
    ws['!merges'] = ws['!merges'].map(m => ({
      s: { r: m.s.r, c: m.s.c >= 6 ? m.s.c - 1 : m.s.c },
      e: { r: m.e.r, c: m.e.c - 1 }
    })).filter(m => m.e.c >= m.s.c && m.e.r >= m.s.r);
    if (!ws['!merges'].length) delete ws['!merges'];
  }
  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = 5; C <= range.e.c; C++) {
      const tujuan = XLSX.utils.encode_cell({ r: R, c: C });
      const sumber = XLSX.utils.encode_cell({ r: R, c: C + 1 });
      if (C === range.e.c) delete ws[tujuan];
      else if (ws[sumber]) ws[tujuan] = ws[sumber];
      else delete ws[tujuan];
    }
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: range.s, e: { r: range.e.r, c: range.e.c - 1 } });
  if (ws['!cols'] && ws['!cols'].length > 5) { ws['!cols'].splice(5, 1); if (ws['!cols'][5]) ws['!cols'][5] = { wch: 6 }; }
  if (ws['!autofilter'] && ws['!autofilter'].ref) {
    try {
      const af = XLSX.utils.decode_range(ws['!autofilter'].ref);
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: af.s, e: { r: af.e.r, c: af.e.c - 1 } }) };
    } catch (e) {}
  }
  Object.keys(ws).forEach(alamat => {
    const sel = ws[alamat];
    if (!sel || typeof sel.v !== 'string') return;
    sel.v = sel.v.split('Tahun pelajaran naik otomatis tiap 2 semester, kelas ikut naik.').join('Baris tahun di atas kolom nilai boleh diubah manual; tahun rapor mengikuti baris itu saat Excel diunggah. Kelas naik otomatis tiap 2 semester.');
  });
}
const __unduhBaru5 = function unduhDraft() {
  if (!xlsxSiap()) { toast('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.', 'err'); return; }
  const paket = paketAktifApp();
  const mapel = daftarMapel(paket);
  const tahun = tahunSekarang();
  const jmlSemNil = jumlahSemesterDraf();
  let wbTertangkap = null;
  const writeFileAsli = XLSX.writeFile;
  XLSX.writeFile = function(wb, nama) { wbTertangkap = wb; };
  try { __unduhLama(); } finally { XLSX.writeFile = writeFileAsli; }
  if (!wbTertangkap) return;
  const wb = wbTertangkap;
  kosongkanSemuaTab(wb);
  hapusKolomTahunAwalNilai6(wb.Sheets[SHEET.nilai6]);
  /* Baris tahun di tab Nilai 6 Semester ikut mengikuti B2 (Tahun awal draf),
     supaya tidak perlu diubah manual. */
  const wsN6v5 = wb.Sheets[SHEET.nilai6];
  if (wsN6v5) {
    const jmlV5 = jmlSemNil;
    for (let bi = 0; bi < mapel.length; bi++) {
      const mulaiV5 = 5 + bi * jmlV5;
      for (let s = 0; s < jmlV5; s++) {
        const offV5 = Math.floor(s / 2);
        const addrV5 = XLSX.utils.encode_cell({ r: 4, c: mulaiV5 + s });
        wsN6v5[addrV5] = { t: 's', f: '=LEFT($B$2,4)+' + offV5 + '&"/"&RIGHT($B$2,4)+' + offV5, v: tahunTambah(thNil, offV5) };
      }
    }
  }
  const wsPetunjuk = wb.Sheets[SHEET.petunjuk];
  if (wsPetunjuk) {
    Object.keys(wsPetunjuk).forEach(alamat => {
      const sel = wsPetunjuk[alamat];
      if (!sel || typeof sel.v !== 'string') return;
      sel.v = sel.v
        .split('Cukup isi Kelas Awal dan Tahun Awal; kelas dan tahun naik otomatis tiap 2 semester.').join('Cukup isi Kelas pada baris siswa. Baris tahun di atas kolom nilai boleh diubah manual dan dipakai rapor saat Excel diunggah; kelas naik otomatis tiap 2 semester.')
        .split('Tahun awal bisa diubah manual di kolom "Tahun Awal" pada baris siswa.').join('Tahun tiap semester bisa diubah manual di baris tahun di atas kolom nilai (tab Daftar Nilai dan Nilai 6 Semester). Saat Excel diunggah, tahun rapor mengikuti baris tahun itu.')
        .split('- Naik kelas / ganti tahun? Ubah Kelas Awal dan Tahun Awal pada baris siswa itu. Semester berikutnya ikut naik otomatis.').join('- Naik kelas / ganti tahun? Ubah baris tahun di atas kolom nilai. Tahun rapor mengikuti baris itu saat Excel diunggah.')
        .split('- Tahun Awal: tahun pelajaran semester 1 siswa itu.').join('- Kolom Tahun Awal per siswa sudah dihapus. Pakai baris tahun di atas kolom nilai.');
    });
  }
  const thNil = tahun;
  const lebarNil = 6 + mapel.length * jmlSemNil - 1;
  const barisKosongNil = () => new Array(lebarNil).fill('');
  const nRows = [['DAFTAR NILAI — ' + (PAKET_LABEL[paket] || paket)],
    ['Tahun awal draf', thNil, '', '', '', 'Jumlah semester', jmlSemNil],
    ['Draf kosong: isi sendiri. Satu siswa satu baris. Tiap mata pelajaran punya kolom semester 1 sampai ' + jmlSemNil + ', dan warnanya berbeda untuk tiap mata pelajaran. Isi angka 0-100 pada semester yang ada. Baris tahun di atas kolom nilai boleh diubah manual; saat Excel diunggah, tahun pada rapor mengikuti baris tahun itu. Kolom Tahun Awal per siswa tidak ada lagi. Tahun pelajaran dan kelas naik otomatis tiap 2 semester.']];
  nRows[3] = barisKosongNil(); nRows[4] = barisKosongNil(); nRows[5] = barisKosongNil();
  const hNil = ['No', 'NISN', 'NIPD', 'Nama', 'Kelas'];
  const mergesNil = [];
  mapel.forEach((m, bi) => {
    const mulai = 5 + bi * jmlSemNil;
    nRows[3][mulai] = m.nama;
    for (let s = 0; s < jmlSemNil; s++) {
      const offNil5 = Math.floor(s / 2);
      nRows[4][mulai + s] = { t: 's', f: '=LEFT($B$2,4)+' + offNil5 + '&"/"&RIGHT($B$2,4)+' + offNil5, v: tahunTambah(thNil, offNil5) };
      nRows[5][mulai + s] = s + 1;
      hNil[mulai + s] = m.nama + ' — ' + (s + 1);
    }
    if (jmlSemNil > 1) mergesNil.push({ s: { r: 3, c: mulai }, e: { r: 3, c: mulai + jmlSemNil - 1 } });
  });
  nRows[6] = hNil;
  let noNil = 1;
  for (let q = 0; q < JUMLAH_BARIS_DRAF; q++) { const kosong = [noNil++, '', '', '', '']; for (let k = 0; k < mapel.length * jmlSemNil; k++) kosong.push(''); nRows.push(kosong); }
  const nCols = [{ wch: 5 }, { wch: 15 }, { wch: 13 }, { wch: 50 }, { wch: 8 }];
  for (let k = 0; k < mapel.length * jmlSemNil; k++) nCols.push({ wch: 6 });
  const wsNilai = XLSX.utils.aoa_to_sheet(nRows);
  wsNilai['!cols'] = nCols;
  wsNilai['!autofilter'] = { ref: 'A7:' + XLSX.utils.encode_col(hNil.length - 1) + nRows.length };
  if (mergesNil.length) wsNilai['!merges'] = mergesNil;
  for (let q = 0; q < JUMLAH_BARIS_DRAF; q++) {
    const r = 8 + q;
    const i = q;
    const src = 5 + i;
    ['B','C','D','E'].forEach(kol => {
      wsNilai[kol + r] = { t: 's', f: "'Data Siswa'!" + kol + src, v: '' };
    });
  }
  const idxLama = wb.SheetNames.indexOf(SHEET.nilai);
  if (idxLama >= 0) wb.SheetNames.splice(idxLama, 1);
  wb.Sheets[SHEET.nilai] = wsNilai;
  wb.SheetNames.splice(idxLama >= 0 ? idxLama : wb.SheetNames.length, 0, SHEET.nilai);
  const namaBerkas = 'draft-rapor-' + paket + '-' + String(tahun).replace('/', '-') + '.xlsx';
  try {
    const bytesX = __warnaiBaru(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }), mapel, jmlSemNil, SHEET.nilai, 5);
    const blobX = new Blob([bytesX], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const aEl = document.createElement('a');
    aEl.href = URL.createObjectURL(blobX); aEl.download = namaBerkas; aEl.click(); URL.revokeObjectURL(aEl.href);
  } catch (e) { XLSX.writeFile(wb, namaBerkas); }
  toast('Draf kosong diunduh: Data Siswa, Daftar Nilai (1 siswa 1 baris), Nilai ' + jmlSemNil + ' Semester, Capaian, dan KKM sudah kosong dan siap diisi sendiri.', 'ok');
};
window.unduhDraft = __unduhBaru5;
const __imporNilai6V4 = imporNilai6Sheet;
const __impor6Baru5 = function imporNilai6Sheet(rows, hasil) {
  const salin = (rows || []).map(r => Array.isArray(r) ? r.slice() : r);
  const hIdx = salin.findIndex(r => r && norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  const sebelumKunci = {};
  DB.students.forEach(st => { sebelumKunci[st.id] = new Set(Object.keys(st.records || {})); });
  let tahunBaris = [];
  let pakaiTahunBaris = false;
  let thDasarBaris = '';
  const semesterDariKunci = (k, dasar) => {
    const p = String(k || '').split('|');
    const thn = parseInt(String(p[0] || '').slice(0, 4), 10);
    const bs = parseInt(String(dasar || '').slice(0, 4), 10);
    if (!thn || !bs) return 0;
    return 2 * (thn - bs) + (/genap/i.test(p[1] || '') ? 2 : 1);
  };
  if (hIdx >= 0) {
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
    for (let r = hIdx - 1; r >= Math.max(0, hIdx - 4); r--) {
      const sel = salin[r] || [];
      let cocok = 0;
      const terlihat = {};
      kolomSini.forEach(kol => {
        if (terlihat[kol.k]) return;
        if (/^\d{4}\s*\/\s*\d{4}$/.test(String(sel[kol.i] == null ? '' : sel[kol.i]).trim())) { cocok++; terlihat[kol.k] = true; }
      });
      if (cocok >= 2 && kolomSini.length) {
        const calon = [];
        kolomSini.forEach(kol => {
          if (calon[kol.k] !== undefined) return;
          const m = String(sel[kol.i] == null ? '' : sel[kol.i]).trim().match(/^(\d{4})\s*\/\s*(\d{4})$/);
          if (m) calon[kol.k] = m[1] + '/' + m[2];
        });
        if (calon[1]) { tahunBaris = calon; break; }
      }
    }
    if (tahunBaris[1]) {
      pakaiTahunBaris = true;
      thDasarBaris = tahunBaris[1];
      const cThn = (salin[hIdx] || []).findIndex(c => norm(c) === 'tahunawal');
      if (cThn >= 0) {
        for (let r = hIdx + 1; r < salin.length; r++) { if (salin[r]) salin[r][cThn] = thDasarBaris; }
      }
      for (let r = 0; r < hIdx; r++) {
        const sel = salin[r] || [];
        for (let i = 0; i < sel.length - 1; i++) {
          if (/^tahunawal/.test(norm(sel[i]))) salin[r][i + 1] = thDasarBaris;
        }
      }
    }
  }
  if (hIdx >= 0) { (salin[hIdx] || []).forEach((c, i) => { if (norm(c) === 'kelasawal') salin[hIdx][i] = 'Kelas'; }); }
  __imporNilai6V4(salin, hasil);
  if (pakaiTahunBaris) {
    DB.students.forEach(st => {
      const sebelum = sebelumKunci[st.id] || new Set();
      const hasilRecords = {};
      recList(st).forEach(k => {
        const rec = st.records[k];
        if (!rec || sebelum.has(k)) { if (rec) hasilRecords[k] = rec; return; }
        const kk = semesterDariKunci(k, thDasarBaris);
        const thBaru = (kk >= 1 && tahunBaris[kk]) ? tahunBaris[kk] : String(k).split('|')[0];
        const smBaru = /genap/i.test(String(k).split('|')[1] || '') ? 'Genap' : 'Ganjil';
        const kunciBaru = thBaru + '|' + smBaru;
        rec.tahun = thBaru;
        rec.semester = smBaru;
        if (!hasilRecords[kunciBaru]) {
          hasilRecords[kunciBaru] = rec;
        } else {
          const lama = hasilRecords[kunciBaru];
          lama.nilai = Object.assign({}, lama.nilai || {}, rec.nilai || {});
          lama.kkm = Object.assign({}, lama.kkm || {}, rec.kkm || {});
          lama.capaian = Object.assign({}, lama.capaian || {}, rec.capaian || {});
        }
        if (st.aktif === k) st.aktif = kunciBaru;
      });
      st.records = hasilRecords;
    });
  }
  DB.students.forEach(st => {
    Object.keys(st.records || {}).forEach(k => { const r = st.records[k]; if (r && !Object.keys(r.nilai || {}).length && !r.kelas) delete st.records[k]; });
    const ks = recList(st).filter(k => Object.keys(st.records[k].nilai || {}).length);
    if (ks.length) {
      const pertama = ks[0].split('|')[0];
      const th0 = parseInt(pertama.slice(0,4),10);
      const kelas0 = st.records[ks[0]].kelas || kelasSiswa(st);
      const kk0 = pakaiTahunBaris ? semesterDariKunci(ks[0], thDasarBaris) : 0;
      ks.forEach(k => {
        const th = parseInt(k.split('|')[0].slice(0,4),10);
        let langkah = Math.max(0, th - th0);
        if (pakaiTahunBaris && kk0 >= 1) {
          const kk = semesterDariKunci(k, thDasarBaris);
          if (kk >= 1) langkah = Math.max(0, Math.floor((kk - 1) / 2) - Math.floor((kk0 - 1) / 2));
        }
        const r = st.records[k];
        const kls = kelasKe(paketOf(st), kelas0, langkah);
        if (kls) r.kelas = kls;
        r.tingkatanManual = false;
        r.tingkatan = tingkatanDariKelas(r.kelas) || r.tingkatan;
      });
      Object.keys(st.records || {}).forEach(k => { const r = st.records[k]; if (r && !Object.keys(r.nilai || {}).length) delete st.records[k]; });
      if (!st.records[st.aktif]) st.aktif = ks[ks.length-1];
    }
  });
}
window.imporNilai6Sheet = __impor6Baru5;
const __imporBaru5 = function imporNilaiSheet(rows, hasil) {
  const hIdx = (rows || []).findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  const formatBaru = hIdx >= 0 && (rows[hIdx] || []).some(c => /[—–-]\s*\d{1,2}\s*$/.test(String(c || '')));
  if (formatBaru) { if (!hasil.nilai) __impor6Baru5(rows, hasil); return; }
  __imporNilaiLama(rows, hasil);
}
window.imporNilaiSheet = __imporBaru5;
