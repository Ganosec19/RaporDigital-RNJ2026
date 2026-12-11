/* ==== Excel baru: 1 siswa = 1 baris pada Daftar Nilai, tiap mapel kolom semester 1-6, warna beda per mapel. Muat file ini SETELAH app.js. ====
   Draf yang diunduh selalu KOSONG (hanya kerangka): tidak ada nama siswa,
   tidak ada nilai, tidak ada capaian dari data lama. Data lama di aplikasi
   tetap ada dan tidak berubah; draf kosong ini yang diisi guru lalu
   diunggah kembali. 400 baris kosong disiapkan sebagai kerangka (guru
   menghapus baris yang tidak dipakai, atau menambah baris bila perlu). ==== */
function kolomIdxXlsx(ab) {
  let n = 0;
  for (let i = 0; i < ab.length; i++) n = n * 26 + (ab.charCodeAt(i) - 64);
  return n - 1;
}
function indeksKolomXlsx(n) {
  let s = '';
  n++;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
let __tabelCrc32 = null;
function crc32Xlsx(bytes) {
  if (!__tabelCrc32) {
    __tabelCrc32 = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      __tabelCrc32[n] = c >>> 0;
    }
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = __tabelCrc32[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function bacaZipXlsx(bytes) {
  if (!(bytes instanceof Uint8Array)) bytes = new Uint8Array(bytes);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = o => dv.getUint16(o, true), u32 = o => dv.getUint32(o, true);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0 && i >= bytes.length - 22 - 65536; i--) {
    if (u32(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('berkas zip tidak terbaca');
  const total = u16(eocd + 10);
  let off = u32(eocd + 16);
  const entries = [];
  const td = new TextDecoder();
  for (let n = 0; n < total; n++) {
    if (off + 46 > bytes.length || u32(off) !== 0x02014b50) break;
    const crc = u32(off + 16), csize = u32(off + 20);
    const nlen = u16(off + 28), xlen = u16(off + 30), clen = u16(off + 32);
    const lho = u32(off + 42);
    const name = td.decode(bytes.subarray(off + 46, off + 46 + nlen));
    if (lho + 30 > bytes.length || u32(lho) !== 0x04034b50) break;
    const dstart = lho + 30 + u16(lho + 26) + u16(lho + 28);
    entries.push({ name, crc, data: bytes.slice(dstart, dstart + csize) });
    off += 46 + nlen + xlen + clen;
  }
  return entries;
}
function tulisZipXlsx(entries) {
  const td = new TextEncoder();
  const u16b = v => { const b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v & 0xFFFF, true); return b; };
  const u32b = v => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0, true); return b; };
  const gabung = arr => {
    let len = 0;
    arr.forEach(x => { len += x.length; });
    const out = new Uint8Array(len);
    let p = 0;
    arr.forEach(x => { out.set(x, p); p += x.length; });
    return out;
  };
  const tglDos = ((2026 - 1980) << 9) | (12 << 5) | 11;
  const pusat = [], bagian = [];
  let offset = 0;
  entries.forEach(e => {
    const namaB = td.encode(e.name);
    const lokal = gabung([u32b(0x04034b50), u16b(20), u16b(0x800), u16b(0), u16b(0), u16b(tglDos),
      u32b(e.crc), u32b(e.data.length), u32b(e.data.length), u16b(namaB.length), u16b(0), namaB, e.data]);
    const tengah = gabung([u32b(0x02014b50), u16b(20), u16b(20), u16b(0x800), u16b(0), u16b(0), u16b(tglDos),
      u32b(e.crc), u32b(e.data.length), u32b(e.data.length), u16b(namaB.length), u16b(0), u16b(0), u16b(0),
      u16b(0), u32b(0), u32b(offset), namaB]);
    bagian.push(lokal);
    pusat.push(tengah);
    offset += lokal.length;
  });
  const cd = gabung(pusat);
  const akhir = gabung([u32b(0x06054b50), u16b(0), u16b(0), u16b(entries.length), u16b(entries.length),
    u32b(cd.length), u32b(offset), u16b(0)]);
  return gabung(bagian.concat([cd, akhir]));
}

/* Warna berbeda untuk tiap mata pelajaran pada tab "Daftar Nilai".
   Pustaka Excel gratis tidak menulis warna sel, jadi warna latar
   ditambahkan langsung ke berkas .xlsx sesudah ditulis: judul mapel
   (baris 4), nomor semester (baris 6), judul kolom (baris 7), dan
   seluruh kolom nilai tiap siswa (baris 8 ke bawah). */
const WARNA_MAPEL = ['DCE6F1', 'FCE4D6', 'E2EFDA', 'FFF2CC', 'E4DFEC', 'F8CBAD', 'DAEEF3', 'FCE4EC', 'E8F5E9', 'FFF3E0', 'E8EAF6', 'F3E5F5'];
function warnaiTabNilai(bytes, mapel, jmlSem, namaSheet) {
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
      if (col < 6) return { col, sel };
      const bi = Math.floor((col - 6) / jmlSem);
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
          const col = 6 + bi * jmlSem + s2;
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


const __unduhLama = unduhDraft;
const JUMLAH_BARIS_DRAF = 400;
function kosongkanSemuaTab(wb) {
  {
    const namaTab = wb.SheetNames.slice();
    namaTab.forEach(nama => {
      if (nama === SHEET.petunjuk) return;
      const ws = wb.Sheets[nama];
      if (!ws) return;
      let ref = ws['!ref'] || '';
      let s, e;
      try { const r = XLSX.utils.decode_range(ref); s = r.s; e = r.e; }
      catch (err) { s = { r: 0, c: 0 }; e = { r: 3, c: 1 }; }
      if (!e || e.r < 3) { e = { r: Math.max(3, (e && e.r) || 3), c: Math.max((e && e.c) || 1, 1) }; }
      const mulaiHapus = (nama === SHEET.siswa) ? 4 : (nama === SHEET.capaian) ? 3 : (nama === SHEET.kkm) ? 2 : 7;
      for (let R = s.r; R <= e.r; R++) {
        for (let C = s.c; C <= e.c; C++) {
          if (R < mulaiHapus) continue;
          const addr = XLSX.utils.encode_cell({ r: R, c: C });
          delete ws[addr];
        }
      }
      ws['!ref'] = XLSX.utils.encode_range({ s: { r: s.r, c: s.c }, e: { r: Math.max(e.r, mulaiHapus + JUMLAH_BARIS_DRAF), c: e.c } });
    });
  }
}
const __unduhBaru = function unduhDraft() {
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
  const thNil = tahun;
  const lebarNil = 6 + mapel.length * jmlSemNil;
  const barisKosongNil = () => new Array(lebarNil).fill('');
  const nRows = [['DAFTAR NILAI — ' + (PAKET_LABEL[paket] || paket)],
    ['Tahun awal draf', thNil, '', '', '', 'Jumlah semester', jmlSemNil],
    ['Draf kosong: isi sendiri. Satu siswa satu baris. Tiap mata pelajaran punya kolom semester 1 sampai ' + jmlSemNil + ', dan warnanya berbeda untuk tiap mata pelajaran. Isi angka 0-100 pada semester yang ada. Tahun pelajaran dan kelas naik otomatis tiap 2 semester.']];
  nRows[3] = barisKosongNil(); nRows[4] = barisKosongNil(); nRows[5] = barisKosongNil();
  const hNil = ['No', 'NISN', 'NIPD', 'Nama', 'Kelas', 'Tahun Awal'];
  const mergesNil = [];
  mapel.forEach((m, bi) => {
    const mulai = 6 + bi * jmlSemNil;
    nRows[3][mulai] = m.nama;
    for (let s = 0; s < jmlSemNil; s++) {
      nRows[4][mulai + s] = tahunTambah(thNil, Math.floor(s / 2));
      nRows[5][mulai + s] = s + 1;
      hNil[mulai + s] = m.nama + ' — ' + (s + 1);
    }
    if (jmlSemNil > 1) mergesNil.push({ s: { r: 3, c: mulai }, e: { r: 3, c: mulai + jmlSemNil - 1 } });
  });
  nRows[6] = hNil;
  let noNil = 1;
  for (let q = 0; q < JUMLAH_BARIS_DRAF; q++) { const kosong = [noNil++, '', '', '', '', thNil]; for (let k = 0; k < mapel.length * jmlSemNil; k++) kosong.push(''); nRows.push(kosong); }
  const nCols = [{ wch: 5 }, { wch: 15 }, { wch: 13 }, { wch: 50 }, { wch: 8 }, { wch: 13 }];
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
    const bytesX = warnaiTabNilai(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }), mapel, jmlSemNil, SHEET.nilai);
    const blobX = new Blob([bytesX], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const aEl = document.createElement('a');
    aEl.href = URL.createObjectURL(blobX); aEl.download = namaBerkas; aEl.click(); URL.revokeObjectURL(aEl.href);
  } catch (e) { XLSX.writeFile(wb, namaBerkas); }
  toast('Draf kosong diunduh: Data Siswa, Daftar Nilai (1 siswa 1 baris), Nilai ' + jmlSemNil + ' Semester, Capaian, dan KKM sudah kosong dan siap diisi sendiri.', 'ok');
};
window.unduhDraft = __unduhBaru;
const __imporNilaiLama = imporNilaiSheet;
const __imporNilai6Lama = imporNilai6Sheet;
const __impor6Baru = function imporNilai6Sheet(rows, hasil) {
  const salin = (rows || []).map(r => Array.isArray(r) ? r.slice() : r);
  const hIdx = salin.findIndex(r => r && norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdx >= 0) { (salin[hIdx] || []).forEach((c, i) => { if (norm(c) === 'kelasawal') salin[hIdx][i] = 'Kelas'; }); }
  __imporNilai6Lama(salin, hasil);
  DB.students.forEach(st => {
    Object.keys(st.records || {}).forEach(k => { const r = st.records[k]; if (r && !Object.keys(r.nilai || {}).length && !r.kelas) delete st.records[k]; });
    const ks = recList(st).filter(k => Object.keys(st.records[k].nilai || {}).length);
    if (ks.length) {
      const pertama = ks[0].split('|')[0];
      const th0 = parseInt(pertama.slice(0,4),10);
      const kelas0 = st.records[ks[0]].kelas || kelasSiswa(st);
      ks.forEach(k => {
        const th = parseInt(k.split('|')[0].slice(0,4),10);
        const langkah = Math.max(0, th - th0);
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
const __imporBaru = function imporNilaiSheet(rows, hasil) {
  const hIdx = (rows || []).findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  const formatBaru = hIdx >= 0 && (rows[hIdx] || []).some(c => /[—–-]\s*\d{1,2}\s*$/.test(String(c || '')));
  if (formatBaru) { if (!hasil.nilai) __impor6Baru(rows, hasil); return; }
  __imporNilaiLama(rows, hasil);
}
window.imporNilai6Sheet = __impor6Baru;
window.imporNilaiSheet = __imporBaru;

/* Pasang ulang tombol Unduh: pendengar lama terikat ke fungsi lama sebelum patch ini dimuat. */
(function () {
  function pasangUlang() {
    var b = document.getElementById('btnUnduhDraft');
    if (!b || b.__patchExcelBaru) return false;
    b.__patchExcelBaru = true;
    var klon = b.cloneNode(true);
    klon.__patchExcelBaru = true;
    klon.addEventListener('click', function () { window.unduhDraft(); });
    if (b.parentNode) b.parentNode.replaceChild(klon, b);
    return true;
  }
  if (!pasangUlang()) {
    var __cek = setInterval(function () { if (pasangUlang()) clearInterval(__cek); }, 300);
    setTimeout(function () { clearInterval(__cek); }, 20000);
  }
})();

/* Perbaiki halaman: kembalikan kotak yang hilang sesudah unggahan halaman yang salah.
   Semua kotak ini dipakai app.js lama. Fungsi ini hanya menambah kotak yang belum ada. */
(function () {
  var d = document;
  function ada(id) { return !!d.getElementById(id); }
  function cari(id) { return d.getElementById(id); }
  function buatDiv(id, cls, parent) {
    var el = d.createElement('div');
    el.id = id; el.className = cls || 'field'; el.hidden = true;
    if (parent) parent.appendChild(el);
    return el;
  }
  function perbaiki() {
    if (!ada('wmSize')) {
      var prev = cari('wmPreview');
      var kartu = prev ? prev.parentNode : null;
      if (kartu) {
        var ukuranBaris = kartu.querySelector('.range-row');
        var lapangan = ukuranBaris ? ukuranBaris.parentNode : null;
        if (lapangan) {
          lapangan.innerHTML = '<label>Ukuran watermark</label><div class="range-row"><input type="range" id="wmSize" min="40" max="190" step="5"><output id="wmSizeOut"></output></div>';
        }
        var field2 = d.createElement('div'); field2.className = 'field'; field2.style.marginTop = '12px';
        field2.innerHTML = '<label>Kepekatan (opacity)</label><div class="range-row"><input type="range" id="wmOpacity" min="2" max="40" step="1"><output id="wmOpacityOut"></output></div>';
        kartu.appendChild(field2);
      }
    }
    if (!ada('printSiswaCari')) {
      var wrap = cari('printSiswaWrap');
      if (wrap) {
        wrap.innerHTML = '<div class="row" style="margin-bottom:6px"><input id="printSiswaCari" placeholder="Cari nama / NISN…" style="flex:1 1 100%;min-width:0"><button class="btn btn-sm" id="btnSiswaSemua" type="button">Pilih semua</button><button class="btn btn-sm" id="btnSiswaKosong" type="button">Kosongkan</button></div><div class="semester-pick pick-scroll" id="printSiswaList"></div><div class="hint" id="printSiswaInfo" style="margin:6px 0 0;font-size:11.5px"></div>';
      }
      if (!ada('printKelasWrap')) {
        var sesudah = wrap ? wrap.parentNode : null;
        if (sesudah && wrap) {
          var kd = d.createElement('div'); kd.className = 'field'; kd.id = 'printKelasWrap'; kd.hidden = true;
          kd.innerHTML = '<label>Kelas</label><select id="printKelas"></select>';
          if (wrap.nextSibling) sesudah.insertBefore(kd, wrap.nextSibling); else sesudah.appendChild(kd);
        }
      }
    }
    if (!ada('rekapInfo')) {
      var btn = cari('btnRekapCsv');
      if (btn && btn.id === 'btnRekapCsv' && btn.parentNode) {
        var span = d.createElement('span'); span.className = 'hint'; span.id = 'rekapInfo'; span.style.margin = '0';
        btn.parentNode.appendChild(span);
      }
    }
    return ada('wmSize') && ada('printSiswaCari') && ada('rekapInfo');
  }
  if (!perbaiki()) {
    var __cek2 = setInterval(function () { if (perbaiki()) clearInterval(__cek2); }, 300);
    setTimeout(function () { clearInterval(__cek2); }, 20000);
  }
})();
