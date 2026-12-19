/* =========================================================
   APLIKASI RAPOR DIGITAL — logika, penyimpanan, copas nilai
   ========================================================= */

const PAKET_APP = (() => {
  const p = (new URLSearchParams(location.search).get('paket') || '').trim();
  if (p && PAKET[p]) return p;
  /* Tautan bersih (/rapor tanpa ?paket=) memakai Paket C — IPS,
     supaya data yang sudah ada tetap terbuka. Paket lain tetap
     bisa dibuka lewat tautan ?paket=A, ?paket=B, ?paket=C-IPA. */
  return 'C-IPS';
})();
const KEY = 'raporDigital.v2' + (PAKET_APP ? '.' + PAKET_APP : '');
const $ = (sel, root = document) => (root || document).querySelector(sel);
const $$ = (sel, root = document) => Array.from((root || document).querySelectorAll(sel));

let DB = loadDB();
const DB_BRANCH = (() => {
  const b = String(sessionStorage.getItem('raporBranch') || '').trim().toLowerCase();
  return ['jakarta','tangerang','cikarang','depok','pusat'].includes(b) ? b : '';
})();
const DB_ROLE = String(sessionStorage.getItem('raporRole') || '').trim().toLowerCase();
let __serverReady = false;
let __syncTimer = null;
function jadwalSinkronServer() {
  if (!__serverReady || !DB_BRANCH) return;
  clearTimeout(__syncTimer);
  __syncTimer = setTimeout(simpanKeServer, 900);
}
async function simpanKeServer() {
  if (!DB_BRANCH) return false;
  try {
    const r = await fetch('/api/data/' + encodeURIComponent(DB_BRANCH) + '/' + encodeURIComponent(PAKET_APP), {
      method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: DB })
    });
    if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Gagal menyimpan ke server.'); }
    return true;
  } catch (e) { toast('Data belum tersimpan di server: ' + e.message, 'err'); return false; }
}
async function muatDariServer() {
  if (!DB_BRANCH) return false;
  try {
    const r = await fetch('/api/data/' + encodeURIComponent(DB_BRANCH) + '/' + encodeURIComponent(PAKET_APP), { credentials: 'same-origin' });
    if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'Gagal memuat data server.'); }
    const d = await r.json();
    if (d && d.data && d.data.school && Array.isArray(d.data.students)) {
      DB = d.data; __serverReady = true;
      try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {}
      return true;
    }
    __serverReady = true;
    await simpanKeServer();
    return true;
  } catch (e) { toast('Belum dapat memuat data server: ' + e.message, 'err'); return false; }
}
function validasiCadangan(d) {
  if (!d || !d.school || !Array.isArray(d.students)) throw new Error('format');
  const salinan = JSON.parse(JSON.stringify(d));
  salinan.school = Object.assign({}, DEFAULT_SCHOOL, salinan.school || {});
  if (!salinan.capaianUmum || typeof salinan.capaianUmum !== 'object') salinan.capaianUmum = {};
  if (!salinan.ekskulUmum || typeof salinan.ekskulUmum !== 'object') salinan.ekskulUmum = {};
  return salinan;
}
function unduhCadanganLengkap() {
  const payload = { aplikasi: 'Rapor Digital PKBM', versiCadangan: 2, paket: PAKET_APP, cabang: DB_BRANCH || '', dibuatPada: new Date().toISOString(), data: DB };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'cadangan-rapor-' + PAKET_APP + '-' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
  return payload;
}
async function ujiDanHapusServer() {
  if (DB_ROLE !== 'pusat') { toast('Penghapusan data server hanya untuk proktor pusat.', 'err'); return; }
  if (!confirm('Proses aman: unduh cadangan lengkap, uji pulihkan ke tempat kosong, lalu proktor memilih cabang dan paket yang dihapus dari server.\n\nFile cadangan yang sudah terunduh tidak ikut terhapus. Lanjutkan unduh dan uji cadangan?')) return;
  const payload = unduhCadanganLengkap();
  try {
    const pulih = validasiCadangan(payload.data || payload);
    if (!Array.isArray(pulih.students)) throw new Error('isi cadangan tidak lengkap');
  } catch (e) { toast('Uji cadangan gagal. Data server tidak dihapus.', 'err'); return; }
  const lagi = prompt('Uji cadangan berhasil.\nKetik cabang yang akan dihapus dari server (jakarta, tangerang, cikarang, depok):');
  const branch = String(lagi || '').trim().toLowerCase();
  if (!['jakarta','tangerang','cikarang','depok'].includes(branch)) { toast('Penghapusan dibatalkan. Cadangan sudah terunduh dan lulus uji.', 'ok'); return; }
  const paket = prompt('Ketik paket yang dihapus dari server (A, B, C-IPS, C-IPA):', PAKET_APP);
  if (!paket || !['A','B','C-IPS','C-IPA'].includes(String(paket).trim())) { toast('Penghapusan dibatalkan. Cadangan sudah terunduh dan lulus uji.', 'ok'); return; }
  if (!confirm('Hapus data server ' + branch + ' Paket ' + paket + '?\nCadangan yang sudah terunduh tetap aman. Data hanya dapat dikembalikan dari file cadangan itu.')) return;
  try {
    const r = await fetch('/api/admin/erase', { method:'POST', credentials:'same-origin', headers:{'content-type':'application/json'}, body: JSON.stringify({ branch, paket: String(paket).trim() }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Gagal menghapus data server.');
    toast('Data server ' + branch + ' Paket ' + paket + ' dihapus. Cadangan tetap diunduh di perangkat ini.', 'ok');
  } catch(e) { toast(e.message, 'err'); }
}

/* kunci semester yang baru dirapikan langsung disimpan sekali */
if (DB.__dirapikan) { delete DB.__dirapikan; save(); }
let ui = { tab: 'sekolah', sid: null };

/* ---------------- penyimpanan ---------------- */
function loadDB() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.school && Array.isArray(d.students)) {
        d.school = Object.assign({}, DEFAULT_SCHOOL, d.school);
        /* alamat contoh lama diganti alamat sekolah yang benar */
        if (/Jl\. Alamat Sekolah No\. 00|Binong/i.test(String(d.school.alamat || ''))) {
          d.school.alamat = DEFAULT_SCHOOL.alamat;
        }
        if (/Jl\. Raya Binong/i.test(String(d.school.alamatHeader || ''))) {
          d.school.alamatHeader = DEFAULT_SCHOOL.alamatHeader;
        }
        if (!d.capaianUmum || typeof d.capaianUmum !== 'object') d.capaianUmum = {};
        if (!d.ekskulUmum || typeof d.ekskulUmum !== 'object') d.ekskulUmum = {};
        if (PAKET_APP) d.students.forEach(s => { s.paket = PAKET_APP; });
        /* data lama: kolom “diterima” belum ada, isi dari kelas yang sudah tersimpan */
        /* data lama: kunci semester bertahun terpotong ("2023/202|Genap") dirapikan */
        if (d.students.map(s => rapikanKunciSiswa(s)).some(Boolean)) d.__dirapikan = true;
        d.students.forEach(s => {
          if (!s.diterimaSebagai) s.diterimaSebagai = 'Peserta Didik';
          if (!String(s.diterimaKelas || '').trim()) {
            const k = String(s.kelas || '').trim() ||
              recList(s).map(x => String((s.records[x] || {}).kelas || '').trim()).filter(Boolean).pop();
            if (k) s.diterimaKelas = k;
          }
        });
        return d;
      }
    }
  } catch (e) { /* data rusak: mulai baru */ }
  return seedDB(PAKET_APP || undefined);
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(DB)); buatSnapshot(); }
  catch (e) { toast('Penyimpanan penuh. Hapus foto/logo besar atau unduh cadangan.', 'err'); }
  jadwalSinkronServer();
}

/* ---------------- riwayat otomatis ----------------
   Setiap 10 menit, satu salinan data disimpan (tanpa foto/logo/TTD
   supaya tidak penuh). Simpan 5 versi terakhir. */
function buatSnapshot() {
  const now = Date.now();
  if (now - (buatSnapshot._t || 0) < 10 * 60 * 1000) return;
  buatSnapshot._t = now;
  try {
    const salinan = JSON.parse(JSON.stringify(DB, (k, v) =>
      /^(foto|logo|ttd|stempel|watermark)/.test(k) ? undefined : v));
    const kunci = KEY + '_snap';
    const daftar = JSON.parse(localStorage.getItem(kunci) || '[]');
    daftar.unshift({ t: now, d: salinan });
    localStorage.setItem(kunci, JSON.stringify(daftar.slice(0, 5)));
  } catch (e) { /* penyimpanan penuh: riwayat dilewati */ }
}

function bukaRiwayat() {
  let daftar = [];
  try { daftar = JSON.parse(localStorage.getItem(KEY + '_snap') || '[]'); } catch (e) {}
  if (!daftar.length) {
    toast('Belum ada riwayat. Riwayat dibuat otomatis tiap 10 menit setelah data diubah.', 'err');
    return;
  }
  const teks = daftar.map((x, i) => (i + 1) + '. ' + new Date(x.t).toLocaleString('id-ID') +
    ' — ' + ((x.d.students || []).length) + ' siswa').join('\n');
  const jawab = prompt('Pulihkan versi yang mana? Ketik angkanya.\n' + teks);
  const i = Number(jawab);
  if (!i || !daftar[i - 1]) return;
  const pilih = daftar[i - 1];
  if (!confirm('Data sekarang akan diganti dengan versi ' + new Date(pilih.t).toLocaleString('id-ID') + '. Lanjutkan?')) return;
  const d = pilih.d;
  d.school = Object.assign({}, DEFAULT_SCHOOL, d.school || {});
  // gambar (logo, TTD, stempel) tidak ikut di riwayat: pakai yang ada sekarang
  ['logo', 'ttdKepala', 'ttdGuru', 'stempel', 'watermark'].forEach(k => {
    if (DB.school[k]) d.school[k] = DB.school[k];
  });
  DB = d;
  ui.sid = DB.students[0] ? DB.students[0].id : null;
  save(); renderAll();
  toast('Riwayat dipulihkan.', 'ok');
}

/* ---------------- mulai dari nol ----------------
   Menghapus semua data yang tersimpan di browser ini: siswa, nilai,
   capaian, riwayat otomatis, dan pengaturan sekolah. Setelah itu
   aplikasi terbuka seperti pertama kali dipakai. */
function kosongkanSemuaData() {
  if (!confirm('Kosongkan SEMUA data di browser ini?\n\nSiswa, nilai, capaian, riwayat otomatis, dan pengaturan sekolah akan hilang. Tindakan ini tidak bisa dibatalkan.')) return;
  if (!confirm('Yakin? Sebaiknya klik “Unduh cadangan (.json)” dulu kalau data masih dibutuhkan.')) return;
  try {
    Object.keys(localStorage)
      .filter(k => k.indexOf('raporDigital.') === 0)
      .forEach(k => localStorage.removeItem(k));
  } catch (e) {}
  location.reload();
}

/* ---------------- rekap & peringkat ---------------- */
const SINGKAT_MAPEL = {
  pabp: 'Agama', ppkn: 'PKn', bindo: 'B. Indo', mat: 'Mat', ipa: 'IPA', ipas: 'IPAS',
  ips: 'IPS', bing: 'B. Ing', sejarah: 'Sejarah', matpem: 'Mat. Pem', fisika: 'Fisika',
  kimia: 'Kimia', biologi: 'Biologi', ekonomi: 'Ekonomi', sosiologi: 'Sosiologi',
  geografi: 'Geografi', sejarahpem: 'Sej. Pem', sbk: 'SBK', pjok: 'PJOK', prakarya: 'Prakarya',
  mancakrida: 'Mancakrida', wajib: 'Keterampilan', ketpilihan: 'Ket. Pilihan',
};

function labelMapel(m) {
  return SINGKAT_MAPEL[m.key] || m.nama.replace(/\s*\(.*\)/, '').slice(0, 12);
}

function tahunRekapTersedia() {
  const set = new Set();
  DB.students.forEach(s => recList(s).forEach(k => set.add(String(k).split('|')[0])));
  return Array.from(set).sort((a, b) => urutKunciSemester(a + '|Ganjil', b + '|Ganjil'));
}

function dataRekap() {
  const tahun = $('#rekapTahun').value;
  const sem = $('#rekapSemester').value;
  const filterKelas = $('#rekapKelas').value;
  const mapel = daftarMapel(paketAktifApp());
  const baris = [];
  DB.students.forEach(s => {
    const r = recDari(s, tahun, sem);
    if (!r) return;
    const kelas = r.kelas || kelasSiswa(s);
    if (filterKelas && String(kelas) !== String(filterKelas)) return;
    const nilai = mapel.map(m => {
      const v = r.nilai ? r.nilai[m.key] : null;
      return (typeof v === 'number' && !isNaN(v)) ? v : null;
    });
    const terisi = nilai.filter(v => v !== null);
    const rata = terisi.length ? terisi.reduce((a, b) => a + b, 0) / terisi.length : null;
    baris.push({ s, kelas: String(kelas || ''), nilai, rata, kosong: mapel.length - terisi.length });
  });
  // urut per kelas, rata-rata tertinggi dulu; yang belum ada nilai di bawah
  baris.sort((a, b) => String(a.kelas).localeCompare(String(b.kelas), 'id', { numeric: true }) ||
    ((b.rata == null ? -1 : b.rata) - (a.rata == null ? -1 : a.rata)));
  let kelasLalu = null, ranking = 0, nomor = 0;
  baris.forEach(b => {
    if (b.kelas !== kelasLalu) { kelasLalu = b.kelas; ranking = 0; }
    b.no = ++nomor;
    b.peringkat = b.rata == null ? '' : ++ranking;
  });
  return { tahun, sem, mapel, baris };
}

function renderRekap() {
  const wadah = $('#rekapWrap');
  if (!wadah) return;

  // isi pilihan tahun (pertahankan pilihan lama)
  const tahunAda = tahunRekapTersedia();
  const aktif = activeRec();
  const tahunLama = $('#rekapTahun').value;
  const tahunPakai = tahunAda.includes(tahunLama) ? tahunLama : (aktif && aktif.tahun && tahunAda.includes(aktif.tahun) ? aktif.tahun : tahunAda[tahunAda.length - 1] || '');
  $('#rekapTahun').innerHTML = tahunAda.map(t => '<option>' + esc(t) + '</option>').join('') || '<option value=""></option>';
  if (tahunPakai) $('#rekapTahun').value = tahunPakai;
  if (!$('#rekapSemester').dataset.siap) {
    if (aktif && aktif.semester) $('#rekapSemester').value = aktif.semester;
    $('#rekapSemester').dataset.siap = '1';
  }

  // isi pilihan kelas
  const kelasSet = new Set(PAKET[paketAktifApp()].kelasList.map(String));
  DB.students.forEach(s => recList(s).forEach(k => { const r = s.records[k]; if (r && r.kelas) kelasSet.add(String(r.kelas)); }));
  const kelasLama = $('#rekapKelas').value;
  $('#rekapKelas').innerHTML = '<option value="">Semua kelas</option>' +
    Array.from(kelasSet).map(k => '<option value="' + esc(k) + '">' + esc(k) + '</option>').join('');
  if (kelasLama) $('#rekapKelas').value = kelasLama;

  if (!tahunAda.length) {
    wadah.innerHTML = '<p class="hint" style="padding:12px;margin:0">Belum ada data semester. Isi dulu di menu 3.</p>';
    $('#rekapInfo').textContent = '';
    return;
  }

  const { mapel, baris } = dataRekap();
  if (!baris.length) {
    wadah.innerHTML = '<p class="hint" style="padding:12px;margin:0">Tidak ada siswa untuk tahun, semester, dan kelas ini.</p>';
    $('#rekapInfo').textContent = '';
    return;
  }

  const head = '<thead><tr><th>No</th><th>Nama</th><th>Kelas</th>' +
    mapel.map(m => '<th title="' + esc(m.nama) + '">' + esc(labelMapel(m)) + '</th>').join('') +
    '<th>Rata-rata</th><th>Peringkat</th><th>Belum terisi</th></tr></thead>';
  const body = '<tbody>' + baris.map(b => '<tr>' +
    '<td class="col-no">' + b.no + '</td>' +
    '<td>' + esc(b.s.nama || '(tanpa nama)') + '</td>' +
    '<td>' + esc(b.kelas) + '</td>' +
    b.nilai.map(v => '<td class="rekap-num">' + (v == null ? '<span class="rekap-kosong">–</span>' : v) + '</td>').join('') +
    '<td class="rekap-num"><b>' + (b.rata == null ? '–' : b.rata.toFixed(1)) + '</b></td>' +
    '<td class="rekap-num">' + (b.peringkat || '–') + '</td>' +
    '<td class="rekap-num">' + (b.kosong || '') + '</td>' +
    '</tr>').join('') + '</tbody>';
  wadah.innerHTML = '<table class="nilai-table rekap-table">' + head + body + '</table>';

  const adaNilai = baris.filter(b => b.rata != null).length;
  $('#rekapInfo').textContent = baris.length + ' siswa · ' + adaNilai + ' sudah ada nilai · ' + mapel.length + ' mapel';
}

function unduhRekapCsv() {
  if (!tahunRekapTersedia().length) { toast('Belum ada data untuk direkap.', 'err'); return; }
  const { tahun, sem, mapel, baris } = dataRekap();
  if (!baris.length) { toast('Tidak ada siswa untuk pilihan ini.', 'err'); return; }
  const head = ['No', 'Nama', 'Kelas'].concat(mapel.map(m => m.nama), ['Rata-rata', 'Peringkat', 'Belum terisi']);
  const rows = baris.map(b => [b.no, b.s.nama || '', b.kelas]
    .concat(b.nilai.map(v => v == null ? '' : v),
      [b.rata == null ? '' : b.rata.toFixed(1), b.peringkat, b.kosong]));
  const isi = [head].concat(rows).map(r => r.map(csvCell).join(';')).join('\r\n');
  const blob = new Blob(['\ufeff' + isi], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'rekap-' + String(tahun).replace(/\//g, '-') + '-' + sem + '.csv';
  a.click();
  URL.revokeObjectURL(a.href);
  toast('Rekap diunduh.', 'ok');
}

function toast(msg, type) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'status ' + (type || 'ok');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.className = 'status'; }, 3800);
}

/* ---------------- helper data ---------------- */
function activeSiswa() {
  if (!DB.students.length) return null;
  let s = DB.students.find(x => x.id === ui.sid);
  if (!s) { s = DB.students[0]; ui.sid = s.id; }
  return s;
}

function paketOf(s) { return PAKET_APP || (s && PAKET[s.paket] ? s.paket : 'A'); }

function newRecord(siswa) {
  const c = PAKET[paketOf(siswa)];
  const kelasAwal = siswa.diterimaKelas || c.kelasList[0];
  return {
    kelas: kelasAwal,
    tingkatan: tingkatanDariKelas(kelasAwal) || c.tingkatan,
    tahun: '2025/2026',
    semester: 'Ganjil',
    nilai: {}, kkm: {}, capaian: {},
    absensi: { izin: '-', sakit: '-', alpa: '-' },
    ekskul: [
      { nama: 'Badminton', keterangan: '' },
      { nama: 'Organisasi WB PKBM', keterangan: '' },
      { nama: 'English Club', keterangan: '' },
    ],
    catatan: '', tempat: '', tanggal: '',
  };
}

/* Sedang mengetik di kolom Tahun Pelajaran: jangan paksa tahun dari kunci
   semester, karena ketikan akan dikembalikan ke tahun lama. */
let editTahun = false;

function ensureRecord(siswa, key) {
  if (!siswa.records) siswa.records = {};
  const lengkapi = (r, k) => {
    const [th, sm] = String(k).split('|');
    /* Kunci semester adalah sumber kebenaran. Tahun & semester di dalam
       catatan harus sama dengan kuncinya, supaya rapor tidak tercetak
       "Ganjil" untuk semua semester (bug data hasil impor lama).
       Pengecualian: saat tahun sedang diketik, isian dibiarkan dulu. */
    if (th && r.tahun !== th && !editTahun) r.tahun = th;
    if (sm && r.semester !== sm) r.semester = sm;
    if (!r.nilai) r.nilai = {};
    // data lama: nilai SBK/PJOK/Prakarya terpisah → satu nilai Keterampilan Wajib
    if (r.nilai.wajib == null) {
      const lama = ['sbk', 'pjok', 'prakarya'].map(x => Number(r.nilai[x])).filter(n => !isNaN(n) && n > 0);
      if (lama.length) r.nilai.wajib = Math.round(lama.reduce((a, b) => a + b, 0) / lama.length);
    }
    if (r.nilai.ketpilihan == null && r.nilai.pilihan != null) r.nilai.ketpilihan = r.nilai.pilihan;
    // tingkatan otomatis mengikuti kelas, kecuali pernah diisi manual
    if (!r.tingkatanManual) {
      const tk = r.tingkatan ? tieTingkatan(r.tingkatan) : '';
      const dariKelas = tingkatanDariKelas(r.kelas);
      if (dariKelas && dariKelas !== tk) r.tingkatan = dariKelas;
    }
    if (!Array.isArray(r.ekskul)) r.ekskul = [];
    r.ekskul.forEach(e => { if (e.predikat == null || e.predikat === '') e.predikat = 'A'; });
    return r;
  };
  if (key) {
    if (!siswa.records[key]) siswa.records[key] = newRecord(siswa);
    return lengkapi(siswa.records[key], key);
  }
  if (!siswa.aktif || !siswa.records[siswa.aktif]) {
    const keys = Object.keys(siswa.records);
    if (keys.length) siswa.aktif = keys[keys.length - 1];
    else {
      siswa.aktif = '2025/2026|Ganjil';
      siswa.records[siswa.aktif] = newRecord(siswa);
    }
  }
  return lengkapi(siswa.records[siswa.aktif], siswa.aktif);
}

function activeRec() {
  const s = activeSiswa();
  return s ? ensureRecord(s) : null;
}

/* "2023 / 2024", "2023-2024" → "2023/2024" · selain itu string kosong. */
function rapikanTahun(nilai) {
  const m = String(nilai || '').trim().replace(/\s*-\s*/g, '/').match(/^(\d{4})\s*\/\s*(\d{4})$/);
  return m ? m[1] + '/' + m[2] : '';
}

/* Urutan semester: tahun terlama dulu, Ganjil sebelum Genap. */
function urutKunciSemester(a, b) {
  const ambil = k => {
    const [th, sm] = String(k).split('|');
    const m = String(th || '').match(/^(\d{4})\s*\/\s*(\d{4})/);
    return [m ? Number(m[1]) : 9999, m ? Number(m[2]) : 9999, /genap/i.test(sm || '') ? 1 : 0];
  };
  const x = ambil(a), y = ambil(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return String(a).localeCompare(String(b));
}

/* Kunci semester harus "YYYY/YYYY|Ganjil" atau "YYYY/YYYY|Genap".
   Data lama kadang menyimpan tahun terpotong ("2023/202|Genap"),
   sehingga daftar menampilkan tahun yang salah. Catatan itu digabung
   ke tahun lengkap yang semesternya sama, lalu kuncinya dirapikan. */
function rapikanKunciSiswa(s) {
  if (!s || !s.records) return false;
  let dirapikan = false;
  Object.keys(s.records).forEach(k => {
    const dari = s.records[k];
    if (!dari) return;
    const pisah = String(k).split('|');
    const sm = /genap/i.test(pisah[1] || '') ? 'Genap' : 'Ganjil';
    let th = rapikanTahun(pisah[0]);
    if (!th) {
      const pendek = String(pisah[0] || '').trim();
      if (!/^\d{4}/.test(pendek)) return;   // tidak bisa ditebak: biarkan
      const calon = Object.keys(s.records)
        .filter(x => x !== k)
        .map(x => ({ th: rapikanTahun(String(x).split('|')[0]), sm: /genap/i.test(String(x).split('|')[1] || '') ? 'Genap' : 'Ganjil' }))
        .filter(x => x.th && (x.th.startsWith(pendek) || pendek.startsWith(x.th)))
        /* tahun dengan semester sama lebih tepat */
        .sort((a, b) => (a.sm === sm ? 0 : 1) - (b.sm === sm ? 0 : 1) || a.th.localeCompare(b.th));
      if (!calon.length) return;
      th = calon[0].th;
    }
    const baru = th + '|' + sm;
    if (baru === k) return;
    if (!s.records[baru]) {
      s.records[baru] = dari;
    } else {
      /* tahun lengkap sudah ada: isi hanya bagian yang masih kosong */
      const ke = s.records[baru];
      ['nilai', 'kkm', 'capaian'].forEach(f => {
        const a = dari[f] || {};
        ke[f] = ke[f] || {};
        Object.keys(a).forEach(x => { if (ke[f][x] == null || ke[f][x] === '') ke[f][x] = a[x]; });
      });
      ['ttdTeks', 'tempat', 'tanggal', 'catatan', 'kelas', 'tingkatan'].forEach(f => {
        if ((ke[f] == null || ke[f] === '') && dari[f] != null && dari[f] !== '') ke[f] = dari[f];
      });
      Object.keys(dari.absensi || {}).forEach(f => {
        if (!ke.absensi) ke.absensi = {};
        if (!ke.absensi[f] || ke.absensi[f] === '-') ke.absensi[f] = dari.absensi[f];
      });
    }
    delete s.records[k];
    if (s.aktif === k) s.aktif = baru;
    dirapikan = true;
  });
  if (s.aktif && s.records[s.aktif]) {
    const [th, sm] = String(s.aktif).split('|');
    if (s.records[s.aktif].tahun !== th) dirapikan = true;
    if (s.records[s.aktif].semester !== sm) dirapikan = true;
    s.records[s.aktif].tahun = th;
    s.records[s.aktif].semester = sm;
  }
  return dirapikan;
}

function recList(siswa) {
  return Object.keys(siswa.records || {}).sort(urutKunciSemester);
}

/* ---------------- form definisi ---------------- */
const JENIS_KELAMIN = ['Laki-laki', 'Perempuan'];
const AGAMA = ['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'];

const SCHOOL_FIELDS = [
  ['namaSekolah', 'Nama Satuan Pendidikan', 'PKBM ...'],
  ['npsn', 'NPSN', 'P0000000'],
  ['alamat', 'Alamat lengkap di cover (tiap baris tampil sebagai baris baru)', 'Jl. ...\nKecamatan ..., Kabupaten ...\nProvinsi ... 00000', 'area'],
  ['alamatHeader', 'Alamat singkat untuk header rapor (1–2 baris)', 'Jl. ..., Kelurahan ..., Kecamatan ..., Kabupaten ..., Banten 00000', 'area'],
  ['kodePos', 'Kode Pos', '00000'],
  ['website', 'Website', 'www.sekolah.sch.id'],
  ['email', 'Email', 'email@sekolah.sch.id'],
  ['telepon', 'Telepon', '08xx-xxxx-xxxx'],
];

const TTD_FIELDS = [
  ['kepalaSekolah', 'Nama Kepala Sekolah', 'NAMA KEPALA SEKOLAH'],
  ['nipKepala', 'NIP Kepala Sekolah', '-'],
  ['waliKelas', 'Nama Wali Kelas', 'NAMA WALI KELAS'],
  ['nipWali', 'NIP Wali Kelas', '-'],
  ['tempatTtd', 'Tempat & tanggal cadangan (bila semester kosong)', 'Kota, 00 Bulan 0000'],
];

/* ---------------- render: sekolah ---------------- */
function renderSchoolForm() {
  $('#schoolForm').innerHTML = SCHOOL_FIELDS.map(([k, label, ph, tipe]) => {
    const val = esc(DB.school[k] || '');
    const kontrol = tipe === 'area'
      ? '<textarea class="plain short" data-school="' + k + '" placeholder="' + esc(ph) + '">' + val + '</textarea>'
      : '<input data-school="' + k + '" value="' + val + '" placeholder="' + esc(ph) + '">';
    return '<div class="field"><label>' + label + '</label>' + kontrol + '</div>';
  }).join('');

  $('#ttdForm').innerHTML = TTD_FIELDS.map(([k, label, ph]) =>
    '<div class="field"><label>' + label + '</label>' +
    '<input data-school="' + k + '" value="' + esc(DB.school[k] || '') + '" placeholder="' + ph + '"></div>'
  ).join('');

  const wadahWali = $('#waliTahunForm');
  if (wadahWali) {
    const peta = DB.school.waliKelasTahun || {};
    const tahun = tahunGuruTersedia();
    wadahWali.innerHTML = tahun.length ? tahun.map(th => {
      const isi = peta[th] || {};
      return '<div class="wali-row" data-tahun="' + esc(th) + '">' +
        '<div class="wali-th">' + esc(th) + '</div>' +
        '<div class="grid2">' +
          '<div class="field"><label>Nama wali kelas</label><input data-wali="nama" data-tahun="' + esc(th) + '" value="' + esc(isi.nama || '') + '" placeholder="' + esc(DB.school.waliKelas || 'NAMA WALI KELAS') + '"></div>' +
          '<div class="field"><label>NIP</label><input data-wali="nip" data-tahun="' + esc(th) + '" value="' + esc(isi.nip || '') + '" placeholder="' + esc(DB.school.nipWali || '-') + '"></div>' +
        '</div>' +
      '</div>';
    }).join('') : '<p class="hint" style="margin:0">Belum ada tahun pelajaran. Tambah semester di menu 3 dulu.</p>';
  }
}

/* ---------------- render: siswa ---------------- */
function kelasSiswa(s) {
  if (s.kelas) return String(s.kelas).trim();
  const keys = recList(s);
  for (let i = keys.length - 1; i >= 0; i--) {
    const v = String((s.records[keys[i]] || {}).kelas || '').trim();
    if (v) return v;
  }
  return String(s.diterimaKelas || '').trim();
}

function renderSiswaList() {
  const grid = $('#siswaGrid');
  if (!grid) return;
  $('#siswaCount').textContent = DB.students.length + ' siswa';
  const head = '<thead><tr>' +
    '<th class="col-no">No</th><th>NIPD</th><th>NISN</th><th>Nama</th>' +
    '<th>Kelas</th><th class="col-jk">L/P</th><th></th></tr></thead>';
  const rows = DB.students.map((s, i) => {
      const laki = !/^p/i.test(s.jenisKelamin || '');
    const opt = '<option value="Laki-laki"' + (laki ? ' selected' : '') + '>L</option>' +
      '<option value="Perempuan"' + (laki ? '' : ' selected') + '>P</option>';
    return '<tr data-row="' + s.id + '"' + (s.id === ui.sid ? ' class="active"' : '') + '>' +
      '<td class="col-no"><span>' + (i + 1) + '</span></td>' +
      '<td><input data-grid="nipd" data-id="' + s.id + '" value="' + esc(s.nipd || '') + '" placeholder="—"></td>' +
      '<td><input data-grid="nisn" data-id="' + s.id + '" value="' + esc(s.nisn || '') + '" placeholder="—"></td>' +
      '<td><input data-grid="nama" data-id="' + s.id + '" value="' + esc(s.nama || '') + '" title="' + esc(s.nama || '') + '"></td>' +
      '<td class="col-kelas"><input data-grid="kelas" data-id="' + s.id + '" value="' + esc(kelasSiswa(s)) + '"></td>' +
      '<td class="col-jk"><select data-grid="jenisKelamin" data-id="' + s.id + '">' + opt + '</select></td>' +
      '<td class="col-act"><button class="icon-btn" data-del="' + s.id + '" title="Hapus siswa">✕</button></td>' +
    '</tr>';
  }).join('');
  grid.innerHTML = head + '<tbody>' + (rows ||
    '<tr><td colspan="7" class="empty">Belum ada siswa. Klik “+ Tambah Siswa” atau tempel dari Excel.</td></tr>') + '</tbody>';
}

/* ---------------- tempel data siswa dari Excel ---------------- */
const SISWA_KOLOM = [
  [/^(no|nomor|nomorurut)$/, null],
  [/^(nipd|nis|nomorinduk|nomorindukpesertadidik)$/, 'nipd'],
  [/^(nisn)$/, 'nisn'],
  [/^(nama|namasiswa|namapesertadidik|namapesertadidik)$/, 'nama'],
  [/^(kelas|rombel)$/, 'kelas'],
  [/^(lp|jk|jeniskelamin)$/, 'jenisKelamin'],
];

function applySiswaPaste() {
  const status = $('#statusSiswa');
  const rows = parseTabel($('#pasteSiswa').value);
  if (!rows.length) { status.className = 'status err'; status.textContent = 'Kotak masih kosong. Salin dulu dari Excel.'; return; }

  let peta = null;
  if (rows[0].some(c => /^nama/i.test(norm(c)))) {
    peta = rows[0].map(c => {
      const n = norm(c);
      const f = SISWA_KOLOM.find(([re]) => re.test(n));
      return f ? f[1] : null;
    });
    rows.shift();
  }

  let baru = 0, ubah = 0, lewat = 0;
  rows.forEach(row => {
    if (!row.length || barisKosong(row)) return;
    const data = {};
    if (peta) {
      peta.forEach((k, i) => { if (k) data[k] = String(row[i] == null ? '' : row[i]).trim(); });
    } else {
      const geser = /^\d{1,3}$/.test(String(row[0] || '').trim()) ? 1 : 0;
      data.nipd = String(row[geser] || '').trim();
      data.nisn = String(row[geser + 1] || '').trim();
      data.nama = String(row[geser + 2] || '').trim();
      data.kelas = String(row[geser + 3] || '').trim();
      data.jenisKelamin = String(row[geser + 4] || '').trim();
    }
    data.nisn = String(data.nisn || '').replace(/\D/g, '');
    if (!data.nama && !data.nisn && !data.nipd) { lewat++; return; }

    let s = cariSiswaDraft(data.nisn, data.nama, data.nipd);
    if (!s) {
      if (!data.nama) { lewat++; return; }
      s = buatSiswaBaru();
      s.nama = data.nama;
      baru++;
    } else ubah++;

    if (data.nama) s.nama = data.nama;
    if (data.nisn) s.nisn = data.nisn;
    if (data.nipd) s.nipd = data.nipd;
    if (data.kelas) {
      s.kelas = data.kelas;
      if (!s.diterimaKelas) s.diterimaKelas = data.kelas;
      ensureRecord(s).kelas = data.kelas;
    }
    if (data.jenisKelamin) s.jenisKelamin = /^l/i.test(data.jenisKelamin) ? 'Laki-laki' : 'Perempuan';
  });

  save();
  renderSiswaList(); renderSiswaForm(); renderPreview();
  status.className = 'status ' + (baru || ubah ? 'ok' : 'err');
  const bagianSiswa = [];
  if (baru) bagianSiswa.push(baru + ' siswa baru');
  if (ubah) bagianSiswa.push(ubah + ' siswa diperbarui');
  status.textContent = (baru || ubah)
    ? bagianSiswa.join(', ') + '.' + (lewat ? ' ' + lewat + ' baris dilewati.' : '')
    : 'Tidak ada baris yang terbaca. Pastikan kolomnya: No, NIPD, NISN, Nama, Kelas, L/P.';
  if (baru || ubah) { $('#pasteSiswa').value = ''; toast('Data siswa diperbarui.', 'ok'); }
}

function renderSiswaForm() {
  const s = activeSiswa();
  const box = $('#siswaForm');
  if (!s) { box.innerHTML = '<p class="hint">Belum ada siswa.</p>'; return; }
  const rec = ensureRecord(s);

  const text = (k, label, ph) => '<div class="field"><label>' + label + '</label>' +
    '<input data-siswa="' + k + '" value="' + esc(s[k] || '') + '" placeholder="' + (ph || '') + '"></div>';
  const area = (k, label) => '<div class="field" style="grid-column:1/-1"><label>' + label + '</label>' +
    '<textarea class="short" data-siswa="' + k + '" style="font-family:inherit;font-size:13px">' + esc(s[k] || '') + '</textarea></div>';

  box.innerHTML = '' +
    '<div class="grid2">' +
      text('nama', 'Nama Peserta Didik') +
      text('noRapor', 'No Rapor') +
      text('nipd', 'Nomor Induk Peserta Didik') +
      text('nisn', 'NISN') +
      '<div class="field"><label>Tempat Lahir</label><input data-siswa="tempatLahir" value="' + esc(s.tempatLahir || '') + '"></div>' +
      '<div class="field"><label>Tanggal Lahir</label><input type="date" data-siswa="tanggalLahir" value="' + esc(s.tanggalLahir || '') + '"></div>' +
      '<div class="field"><label>Jenis Kelamin</label><select data-siswa="jenisKelamin">' +
        JENIS_KELAMIN.map(j => '<option' + (s.jenisKelamin === j ? ' selected' : '') + '>' + j + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Agama</label><select data-siswa="agama">' +
        AGAMA.map(a => '<option' + (s.agama === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></div>' +
      text('anakKe', 'Anak Ke') +
      text('telepon', 'Telepon') +
      area('alamat', 'Alamat Peserta Didik') +
      '<div class="field"><label>Diterima di Kelas</label><input data-siswa="diterimaKelas" value="' + esc(s.diterimaKelas || '') + '" placeholder="Contoh: X"></div>' +
      '<div class="field"><label>Tanggal Diterima</label><input type="date" data-siswa="diterimaTanggal" value="' + esc(s.diterimaTanggal || '') + '"></div>' +
      '<div class="field"><label>Diterima Sebagai</label><input data-siswa="diterimaSebagai" value="' + esc(s.diterimaSebagai || '') + '" placeholder="Peserta Didik"></div>' +
      '<p class="hint" style="grid-column:1/-1;margin:0">Tiga kolom ini mengisi baris “Diterima di sekolah ini di Kelas … pada tanggal … sebagai …” di halaman Keterangan Diri. Kosongkan bila belum diisi; baris itu ditulis hanya dari kolom yang terisi.</p>' +
      '<div class="field"><label>Nama Ayah</label><input data-siswa="ayah" value="' + esc(s.ayah || '') + '"></div>' +
      '<div class="field"><label>Nama Ibu</label><input data-siswa="ibu" value="' + esc(s.ibu || '') + '"></div>' +
      '<div class="field"><label>Pekerjaan Ayah</label><input data-siswa="pekerjaanAyah" value="' + esc(s.pekerjaanAyah || '') + '"></div>' +
      '<div class="field"><label>Pekerjaan Ibu</label><input data-siswa="pekerjaanIbu" value="' + esc(s.pekerjaanIbu || '') + '"></div>' +
      '<div class="field"><label>Nama Wali</label><input data-siswa="wali" value="' + esc(s.wali || '') + '"></div>' +
      '<div class="field"><label>Pekerjaan Wali</label><input data-siswa="pekerjaanWali" value="' + esc(s.pekerjaanWali || '') + '"></div>' +
      (PAKET_APP
        ? '<div class="field"><label>Program Paket</label><input value="' + esc(PAKET_LABEL[PAKET_APP]) + '" readonly></div>'
        : '<div class="field"><label>Program Paket</label><select data-siswa="paket">' +
          Object.keys(PAKET_LABEL).map(k => '<option value="' + k + '"' + (paketOf(s) === k ? ' selected' : '') + '>' + PAKET_LABEL[k] + '</option>').join('') +
        '</select></div>') +
      '<div class="field"><label>Foto (PAS 3×4)</label>' +
        '<div class="row"><label class="btn btn-sm" style="cursor:pointer">Unggah<input type="file" id="fileFoto" accept="image/*" style="display:none"></label>' +
        '<button class="btn btn-sm btn-danger" id="btnHapusFoto">Hapus</button></div>' +
        '<div class="hint" style="margin:6px 0 0">' + (s.foto ? 'Foto terpasang' : 'Belum ada foto — kotak “PAS 3X4” akan tampil') + '</div>' +
      '</div>' +
    '</div>';
  applyLogoSize();
}

/* ---------------- render: semester & nilai ---------------- */
function renderRecForm() {
  const s = activeSiswa();
  renderRecPick();
  if (!s) return;
  const rec = ensureRecord(s);
  const c = PAKET[paketOf(s)];
  const namaSem = ((rec.tahun || '') + ' — ' + (rec.semester || '')).replace(/^ — | — $/g, '');
  $('#recForm').innerHTML = '' +
    '<div class="grid2">' +
      '<div class="field"><label>Tahun Pelajaran</label><input data-rec="tahun" value="' + esc(rec.tahun || '') + '" placeholder="2025/2026" autocomplete="off" spellcheck="false"><div class="hint" style="margin:4px 0 0">Tulis lengkap, contoh 2025/2026. Boleh juga 2025-2026. Cukup tulis 2026, otomatis jadi 2026/2027.</div></div>' +
      '<div class="field"><label>Semester</label><select data-rec="semester">' +
        ['Ganjil', 'Genap'].map(x => '<option' + (rec.semester === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Kelas</label><select data-rec="kelas">' +
        c.kelasList.map(x => '<option' + (rec.kelas === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Tingkatan</label><input data-rec="tingkatan" value="' + esc(rec.tingkatan || tingkatanDariKelas(rec.kelas) || c.tingkatan) + '"><div class="hint" style="margin:4px 0 0">Otomatis dari kelas: kelas 10–11 = Tingkatan 5 (Mahir 1), kelas 12 = Tingkatan 6 (Mahir 2). Hanya untuk semester ini.</div></div>' +
    '</div>' +
    '<div class="hint" style="margin:0 0 6px">Kelas dan tahun pelajaran tersimpan per semester, jadi kelas bisa naik tiap tahun tanpa mengubah rapor tahun lalu.</div>' +
    '<div class="field" style="margin-top:4px">' +
      '<label>Tempat &amp; tanggal rapor — ' + esc(namaSem) + '</label>' +
      '<input data-rec="ttdTeks" value="' + esc(rec.ttdTeks || (rec.tanggal ? ((rec.tempat ? rec.tempat + ', ' : '') + tanggalIndo(rec.tanggal)) : '')) + '" placeholder="Cikarang, 21 Desember 2025">' +
      '<div class="hint" style="margin:6px 0 0">Isian ini hanya untuk semester yang dibuka di atas. Contoh: untuk kelas X semester Genap tahun 2024/2025, pilih <b>2024/2025 — Genap</b> di kotak “Semester yang dibuka”, lalu isi di sini. Bila dikosongkan, rapor mencetak kotak titik-titik. Daftar semua semester ada di menu 6 (Cetak).</div>' +
    '</div>' +
    '<div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">' +
      '<button class="btn btn-sm btn-danger" type="button" id="btnHapusRec">Hapus semester ini</button>' +
      '<button class="btn btn-sm" type="button" id="btnHapusKosong">Hapus semua semester kosong</button>' +
    '</div>' +
    '<div class="hint" style="margin:6px 0 0">Paket C hanya 3 tahun (6 semester). Tombol pertama menghapus semester yang sedang dibuka. Tombol kedua menghapus semua semester yang belum punya nilai, tanggal, atau catatan, jadi daftar tahun kembali rapi. Semester yang sudah terisi tidak ikut terhapus.</div>';
}

/* Semester kosong: belum ada nilai, tanggal, catatan, atau kehadiran.
   Capaian yang masih sama dengan capaian bawaan dianggap kosong. */
function semesterKosong(s, rec) {
  if (!rec) return true;
  const nilai = rec.nilai || {};
  if (Object.keys(nilai).some(k => nilai[k] != null && String(nilai[k]).trim() !== '')) return false;
  const cap = rec.capaian || {};
  const capIsi = Object.keys(cap).some(k => {
    const v = String(cap[k] == null ? '' : cap[k]).trim();
    if (!v) return false;
    const dasar = String(capaianBawaan(paketOf(s), k, rec.kelas, rec.semester) || '').trim();
    return v !== dasar;
  });
  if (capIsi) return false;
  if (String(rec.ttdTeks || '').trim() || String(rec.tanggal || '').trim() || String(rec.catatan || '').trim()) return false;
  const abs = rec.absensi || {};
  const adaAbsen = ['izin', 'sakit', 'alpa'].some(k => {
    const v = String(abs[k] == null ? '' : abs[k]).trim();
    return v && v !== '-' && v !== '0';
  });
  return !adaAbsen;
}

function hapusSemesterAktif() {
  const s = activeSiswa(); if (!s || !s.records[s.aktif]) return;
  hapusSemesterUntuk(s, s.aktif, 'Hapus semester ');
}

function hapusSemesterUntuk(s, k, awalan) {
  if (!s || !s.records[k]) return;
  const [th, sm] = String(k).split('|');
  if (!confirm((awalan || 'Hapus semester ') + th + ' — ' + sm + '?\nSemester ini milik siswa ini saja yang dihapus. Nilai, capaian, dan tanggal semester ini ikut terhapus. Tindakan ini tidak bisa dibatalkan.')) return;
  const aktifDihapus = s.aktif === k;
  delete s.records[k];
  if (aktifDihapus) {
    const keys = recList(s);
    s.aktif = keys.length ? keys[keys.length - 1] : '';
    ui.previewSemua = false;
  }
  save();
  renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview(); renderSiswaList(); renderTanggalCetak(); syncPreviewSelects();
  if (aktifDihapus) toast('Semester ' + th + ' — ' + sm + ' dihapus.', 'ok');
  else toast('Semester ' + th + ' — ' + sm + ' dihapus dari daftar.', 'ok');
}

function hapusSemesterKosong() {
  const s = activeSiswa(); if (!s) return;
  const buang = recList(s).filter(k => k !== s.aktif && semesterKosong(s, s.records[k]));
  if (!buang.length) { toast('Tidak ada semester kosong yang perlu dihapus.', 'ok'); return; }
  if (!confirm('Hapus ' + buang.length + ' semester kosong?\n' +
    buang.map(k => k.split('|').join(' — ')).join('\n') +
    '\n\nSemester yang sudah punya nilai atau tanggal tidak dihapus.')) return;
  buang.forEach(k => { delete s.records[k]; });
  save();
  renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview(); renderSiswaList(); renderTanggalCetak(); syncPreviewSelects();
  toast(buang.length + ' semester kosong dihapus.', 'ok');
}

function renderNilaiEditor() {
  const s = activeSiswa(); if (!s) return;
  const rec = ensureRecord(s);
  const list = daftarMapel(paketOf(s));
  let lastGrup = null;
  const rows = list.map((m, idx) => {
    let head = '';
    if (m.grup !== lastGrup) {
      lastGrup = m.grup;
      const judul = {
        umum: 'Kelompok Mata Pelajaran Umum',
        pilihan: (PAKET[paketOf(s)].pilihanGroup || {}).judul || 'Kelompok Pilihan',
        khusus: 'Kelompok Khusus',
        wajib: 'Keterampilan Wajib',
        ketpilihan: 'Keterampilan Pilihan',
      }[m.grup] || m.grup;
      head = '<tr><td colspan="4" class="grup">' + esc(judul) + '</td></tr>';
    }
    const nv = rec.nilai[m.key] != null ? rec.nilai[m.key] : '';
    const kkm = rec.kkm[m.key] != null ? rec.kkm[m.key] : '';
    return head + '<tr>' +
      '<td>' + esc(m.nama) + '</td>' +
      '<td class="col-kkm"><input class="num" type="number" min="0" max="100" data-kkm="' + m.key + '" value="' + esc(kkm) + '" placeholder="' + (PAKET[paketOf(s)].kkm) + '"></td>' +
      '<td class="col-nilai"><input class="num" type="number" min="0" max="100" data-nilai="' + m.key + '" value="' + esc(nv) + '"></td>' +
      '<td><textarea data-cap="' + m.key + '" placeholder="Capaian kompetensi...">' + esc(rec.capaian[m.key] || capaianUmum(paketOf(s), m.key, rec.kelas, rec.semester) || capaianBawaan(paketOf(s), m.key, rec.kelas, rec.semester)) + '</textarea></td>' +
    '</tr>';
  }).join('');

  const infoCap = $('#capaianBawaanInfo');
  if (infoCap) infoCap.style.display = (paketOf(s) === 'C-IPS' || paketOf(s) === 'C-IPA') ? '' : 'none';

  $('#nilaiEditor').innerHTML = '<table class="nilai-table">' +
    '<thead><tr><th>Mata Pelajaran</th><th>KKM</th><th>Nilai</th><th>Capaian (singkat, ± 12–30 kata)</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>';
}

/* ---------------- keterangan ekstrakurikuler bersama ----------------
   Satu kalimat per kegiatan untuk semua siswa pada kelas dan semester
   yang sama. Mengetik di kartu siswa juga menulis kalimat bersama ini,
   supaya siswa lain langsung melihat kalimat yang sama. Mengosongkan
   kolom memakai kalimat bawaan sesuai predikat. */
function kunciEkskulUmum(kelas, sem) {
  return String(kelas || '').trim() + '|' + (String(sem || '').trim() || 'Ganjil');
}

function ekskulUmumUntuk(kunci, nama) {
  const grup = (DB.ekskulUmum || {})[kunci] || {};
  return grup[String(nama || '').trim().toLowerCase()] || '';
}

function keteranganEkskulBawaan(predikat) {
  const p = String(predikat || 'A').trim().toUpperCase().charAt(0);
  if (p === 'A') return 'Sangat baik, aktif dan konsisten mengikuti kegiatan.';
  if (p === 'B') return 'Baik, mengikuti kegiatan dengan tertib.';
  if (p === 'C') return 'Cukup, perlu lebih aktif mengikuti kegiatan.';
  return 'Mengikuti kegiatan dengan baik.';
}

/* Teks keterangan yang akan tercetak di rapor: kalimat bersama untuk
   semua siswa. Kalimat yang diketik di kartu siswa menimpa kalimat bersama
   dan berlaku untuk semua siswa. Kalimat bawaan dipakai bila keduanya kosong.
   Makna kunci lama: nilai di DB.ekskulUmum dipakai apa adanya, tanpa
   mencocokkan kelas atau semester. */
function keteranganEkskul(e, rec) {
  const sendiri = String((e && e.keterangan) || '').trim();
  if (sendiri) return sendiri;
  const umum = ekskulUmumUntukBelumAda(e && e.nama);
  if (umum) return umum;
  return keteranganEkskulBawaan(e && e.predikat);
}

function ekskulUmumUntukBelumAda(nama) {
  const id = String(nama || '').trim().toLowerCase();
  if (!id) return '';
  const grup = DB.ekskulUmum || {};
  /* data baru: satu kunci khusus. Data lama: cari di semua kunci lama. */
  if (grup._semua && grup._semua[id]) return grup._semua[id];
  for (const kunci of Object.keys(grup)) {
    const teks = grup[kunci] && grup[kunci][id];
    if (teks && String(teks).trim()) return String(teks).trim();
  }
  return '';
}

/* Set 0 artinya tidak pernah ada alasan khusus: semua siswa selalu dianggap bersama. */
const ekskulId = src => String(src || '').trim().toLowerCase();

function tulisKeteranganEkskulBersama(rec, nama, teks) {
  const namaKunci = ekskulId(nama);
  if (!namaKunci) return;
  if (!DB.ekskulUmum || typeof DB.ekskulUmum !== 'object') DB.ekskulUmum = {};
  if (!DB.ekskulUmum._semua || typeof DB.ekskulUmum._semua !== 'object') DB.ekskulUmum._semua = {};
  const bersih = String(teks || '').trim();
  if (bersih) DB.ekskulUmum._semua[namaKunci] = bersih;
  else delete DB.ekskulUmum._semua[namaKunci];
  /* kunci lama apa pun isinya ikut dibersihkan, supaya kalimat lama
     tidak muncul lagi di siswa yang kolomnya kosong */
  Object.keys(DB.ekskulUmum).forEach(kunci => {
    if (kunci === '_semua') return;
    const grupLama = DB.ekskulUmum[kunci];
    if (!grupLama || typeof grupLama !== 'object') return;
    if (bersih) {
      if (namaKunci in grupLama) grupLama[namaKunci] = bersih;
    } else {
      delete grupLama[namaKunci];
    }
  });
  if (!Object.keys(DB.ekskulUmum._semua).length) delete DB.ekskulUmum._semua;
}

function terapkanKeteranganEkskulKeSemua(rec, nama, teks) {
  if (!rec || !Array.isArray(rec.ekskul) || !String(nama || '').trim()) return 0;
  const id = ekskulId(nama);
  let jumlah = 0;
  DB.students.forEach(s => {
    recList(s).forEach(k => {
      const r = s.records[k];
      if (!r || !Array.isArray(r.ekskul)) return;
      r.ekskul.forEach(e => {
        if (ekskulId(e.nama) === id) { e.keterangan = teks; jumlah++; }
      });
    });
  });
  return jumlah;
}

function namaKegiatanEkskul(kelas, sem) {
  const nama = [];
  const tambah = n => {
    const t = String(n || '').trim();
    if (!t) return;
    if (nama.some(x => x.toLowerCase() === t.toLowerCase())) return;
    nama.push(t);
  };
  DB.students.forEach(st => Object.keys(st.records || {}).forEach(k => {
    const r = st.records[k];
    if (!r) return;
    (Array.isArray(r.ekskul) ? r.ekskul : []).forEach(e => tambah(e && e.nama));
  }));
  Object.keys(DB.ekskulUmum || {}).forEach(kunci => {
    Object.keys(DB.ekskulUmum[kunci] || {}).forEach(id => {
      const teks = DB.ekskulUmum[kunci][id];
      if (teks && String(teks).trim()) tambah(id.split(' ').map(w => w ? w.charAt(0).toUpperCase() + w.slice(1) : w).join(' '));
    });
  });
  if (!nama.length) ['Badminton', 'Organisasi WB PKBM', 'English Club'].forEach(tambah);
  return nama;
}

function renderEkskulUmum() {
  const wadah = $('#ekskulUmumWrap');
  if (!wadah) return;
  const c = PAKET[paketAktifApp()];
  const selKelas = $('#ekskulUmumKelas');
  const selSem = $('#ekskulUmumSem');
  if (selKelas && !selKelas.dataset.siap) {
    selKelas.innerHTML = (c.kelasList || []).map(k => '<option>' + esc(k) + '</option>').join('');
    const rec = activeRec();
    if (rec && rec.kelas != null && (c.kelasList || []).map(String).indexOf(String(rec.kelas)) >= 0) {
      selKelas.value = String(rec.kelas);
    }
    if (selSem && rec && rec.semester) selSem.value = rec.semester;
    selKelas.dataset.siap = '1';
  }
  const nama = namaKegiatanEkskul('');
  wadah.innerHTML = '<table class="nilai-table"><thead><tr>' +
    '<th>Kegiatan</th><th>Keterangan untuk semua siswa</th></tr></thead><tbody>' +
    nama.map(n => '<tr><td>' + esc(n) + '</td><td>' +
      '<input data-ekskumum="' + esc(n) + '" value="' + esc(ekskulUmumUntukBelumAda(n)) + '" placeholder="' + esc(keteranganEkskulBawaan('A')) + '"></td></tr>').join('') +
    '</tbody></table>';
  const info = $('#ekskulUmumInfo');
  if (info) info.textContent = nama.length + ' kegiatan. Satu kalimat di sini berlaku untuk SEMUA siswa, kelas dan semester apa pun.';
}

function simpanEkskulUmum() {
  const status = $('#statusEkskulUmum');
  if (!DB.ekskulUmum) DB.ekskulUmum = {};
  const isi = {};
  $$('#ekskulUmumWrap [data-ekskumum]').forEach(el => {
    const t = String(el.value || '').trim();
    if (t) isi[String(el.dataset.ekskumum || '').trim().toLowerCase()] = t;
  });
  if (Object.keys(isi).length) DB.ekskulUmum._semua = isi;
  else delete DB.ekskulUmum._semua;
  const namaKunci = Object.keys(isi);
  if (namaKunci.length) {
    DB.students.forEach(st => recList(st).forEach(k => {
      const r = st.records[k];
      if (!r || !Array.isArray(r.ekskul)) return;
      r.ekskul.forEach(e => {
        const id = ekskulId(e.nama);
        if (namaKunci.indexOf(id) >= 0) e.keterangan = isi[id];
      });
    }));
  }
  save(); renderEkskulUmum(); renderEkskulForm(); renderPreview();
  const jumlah = Object.keys(isi).length;
  if (status) {
    status.className = 'status ' + (jumlah ? 'ok' : 'warn');
    status.textContent = jumlah
      ? jumlah + ' keterangan disimpan. Kalimat ini berlaku untuk SEMUA siswa.'
      : 'Semua keterangan bersama dikosongkan.';
  }
  toast('Keterangan ekstrakurikuler disimpan.', 'ok');
}

function kosongkanEkskulUmum() {
  const kelas = $('#ekskulUmumKelas') ? $('#ekskulUmumKelas').value : '';
  const sem = $('#ekskulUmumSem') ? $('#ekskulUmumSem').value : 'Ganjil';
  if (!confirm('Kosongkan SEMUA keterangan ekstrakurikuler bersama?\nKalimat di rapor siswa yang kolomnya kosong akan kembali ke kalimat bawaan.')) return;
  DB.ekskulUmum = {};
  DB.students.forEach(st => recList(st).forEach(k => {
    const r = st.records[k];
    if (!r || !Array.isArray(r.ekskul)) return;
    r.ekskul.forEach(e => { e.keterangan = ''; });
  }));
  save(); renderEkskulUmum(); renderEkskulForm(); renderPreview();
  const status = $('#statusEkskulUmum');
  if (status) { status.className = 'status warn'; status.textContent = 'Semua keterangan bersama dikosongkan.'; }
}

/* ---------------- daftar hadir cepat satu kelas ---------------- */
function absensiTampil(v) {
  const t = String(v == null ? '' : v).trim();
  return t === '' || t === '-' ? '-' : t;
}

function renderAbsensiGrid() {
  const wadah = $('#absensiGrid');
  if (!wadah) return;
  const c = PAKET[paketAktifApp()];
  const selKelas = $('#absensiKelas');
  const selSem = $('#absensiSem');
  if (selKelas && !selKelas.dataset.siap) {
    selKelas.innerHTML = (c.kelasList || []).map(k => '<option>' + esc(k) + '</option>').join('');
    const rec = activeRec();
    if (rec && rec.kelas != null && (c.kelasList || []).map(String).indexOf(String(rec.kelas)) >= 0) {
      selKelas.value = String(rec.kelas);
    }
    if (selSem && rec && rec.semester) selSem.value = rec.semester;
    selKelas.dataset.siap = '1';
  }
  const kelas = selKelas ? selKelas.value : '';
  const sem = selSem ? selSem.value : 'Ganjil';
  const baris = [];
  DB.students.forEach(st => Object.keys(st.records || {}).forEach(k => {
    const r = st.records[k];
    if (!r) return;
    if (String(r.kelas || '').trim() !== String(kelas || '').trim()) return;
    if ((String(r.semester || '').trim() || 'Ganjil') !== (String(sem || '').trim() || 'Ganjil')) return;
    baris.push({ s: st, r: r, k: k });
  }));
  baris.sort((a, b) => String(a.s.nama || '').localeCompare(String(b.s.nama || ''), 'id'));
  wadah.innerHTML = '<table class="nilai-table"><thead><tr>' +
    '<th>No</th><th>Nama Peserta Didik</th><th>Izin</th><th>Sakit</th><th>Alpa</th></tr></thead><tbody>' +
    (baris.length ? baris.map((b, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(b.s.nama || '') + '</td>' +
      ['izin', 'sakit', 'alpa'].map(a => '<td><input class="num" data-absen-sid="' + esc(b.s.id) + '" data-absen-key="' + esc(b.k) + '" data-absen-jenis="' + a + '" value="' + esc(absensiTampil((b.r.absensi || {})[a])) + '"></td>').join('') +
      '</tr>').join('') : '<tr><td colspan="5">Belum ada siswa di kelas ini.</td></tr>') +
    '</tbody></table>';
  const info = $('#absensiInfo');
  if (info) info.textContent = baris.length
    ? baris.length + ' siswa di kelas ' + kelas + ' semester ' + sem + '. Tulis 0 bila tidak ada, lalu klik Simpan.'
    : 'Belum ada siswa di kelas ' + kelas + ' semester ' + sem + '.';
}

function simpanAbsensiGrid() {
  const status = $('#statusAbsensi');
  let jumlah = 0;
  $$('#absensiGrid [data-absen-sid]').forEach(el => {
    const st = DB.students.find(x => x.id === el.dataset.absenSid);
    if (!st || !st.records || !st.records[el.dataset.absenKey]) return;
    const r = st.records[el.dataset.absenKey];
    if (!r.absensi) r.absensi = {};
    const t = String(el.value || '').trim();
    r.absensi[el.dataset.absenJenis] = t === '' ? '-' : t;
    jumlah++;
  });
  save(); renderEkskulForm(); renderPreview();
  if (status) {
    status.className = 'status ' + (jumlah ? 'ok' : 'warn');
    status.textContent = jumlah ? 'Daftar hadir disimpan untuk ' + jumlah / 3 + ' siswa.' : 'Belum ada siswa untuk disimpan.';
  }
  toast('Daftar hadir disimpan.', 'ok');
}

function isiNolAbsensi() {
  $$('#absensiGrid [data-absen-sid]').forEach(el => { el.value = '0'; });
}

function renderEkskulForm() {
  const s = activeSiswa(); if (!s) return;
  const rec = ensureRecord(s);
  const eks = rec.ekskul && rec.ekskul.length ? rec.ekskul : (rec.ekskul = [{ nama: '', keterangan: '' }]);
  const abs = rec.absensi || (rec.absensi = { izin: '-', sakit: '-', alpa: '-' });

  $('#ekskulForm').innerHTML = '' +
    '<p class="hint" style="margin:0 0 10px">Keterangan di sini berlaku untuk <b>semua siswa</b>. Ketik sekali, ganti siswa lain — kelas atau semester apa pun — kalimatnya tetap sama.</p>' +
    eks.map((e, i) =>
      '<div style="border-bottom:1px solid #f1f5f9;padding-bottom:6px;margin-bottom:6px">' +
        '<div class="grid3" style="grid-template-columns:1fr 88px">' +
          '<div class="field" style="margin:0"><label>Kegiatan ' + (i + 1) + '</label>' +
            '<input data-ekskul-nama="' + i + '" value="' + esc(e.nama || '') + '" placeholder="Badminton"></div>' +
          '<div class="field" style="margin:0"><label>Predikat</label>' +
            '<input data-ekskul-pred="' + i + '" value="' + esc(e.predikat || 'A') + '" placeholder="A"></div>' +
        '</div>' +
        '<div class="field" style="margin:6px 0 0"><label>Keterangan — untuk semua siswa</label>' +
          '<input data-ekskul-ket="' + i + '" value="' + esc(e.keterangan || '') + '" placeholder="' + esc(keteranganEkskul({ keterangan: '', nama: e.nama, predikat: e.predikat }, rec)) + '"></div>' +
      '</div>'
    ).join('') +
    '<div class="grid3" style="margin-top:8px">' +
      '<div class="field" style="margin:0"><label>Izin (hari)</label><input data-abs="izin" value="' + esc(abs.izin || '-') + '"></div>' +
      '<div class="field" style="margin:0"><label>Sakit (hari)</label><input data-abs="sakit" value="' + esc(abs.sakit || '-') + '"></div>' +
      '<div class="field" style="margin:0"><label>Alpa (hari)</label><input data-abs="alpa" value="' + esc(abs.alpa || '-') + '"></div>' +
    '</div>' +
    '<div class="field" style="margin-top:10px"><label>Catatan Wali Kelas</label>' +
      '<textarea class="short" data-catatan style="font-family:inherit;font-size:13px">' + esc(rec.catatan || '') + '</textarea></div>';
}

/* ---------------- render: desain ---------------- */
function renderDesain() {
  const sch = DB.school;
  $('#logoPreview').innerHTML = sch.logo ? '<img src="' + esc(sch.logo) + '" alt="Logo">' : '<span>Belum ada logo</span>';
  $('#wmPreview').innerHTML = sch.watermark ? '<img src="' + esc(sch.watermark) + '" alt="Watermark">' : '<span>Belum ada watermark</span>';
  $('#logoTinggi').value = sch.logoTinggi || 26;
  $('#logoTinggiOut').textContent = (sch.logoTinggi || 26) + ' mm';
  $('#logoSampul').value = sch.logoSampul || 60;
  $('#logoSampulOut').textContent = (sch.logoSampul || 60) + ' mm';
  $('#wmSize').value = sch.watermarkSize || 110;
  $('#wmSizeOut').textContent = (sch.watermarkSize || 110) + ' mm';
  $('#wmOpacity').value = sch.watermarkOpacity || 7;
  $('#wmOpacityOut').textContent = (sch.watermarkOpacity || 7) + '%';
  $$('[data-school=predikatA],[data-school=predikatB],[data-school=predikatC]').forEach(inp => {
    inp.value = sch[inp.dataset.school] || '';
  });
  applyLogoSize();
}

function applyLogoSize() {
  document.documentElement.style.setProperty('--logo-h', (DB.school.logoTinggi || 26) + 'mm');
  document.documentElement.style.setProperty('--cover-logo', (DB.school.logoSampul || 60) + 'mm');
  $$('.kop .kop-logo').forEach(el => {
    el.style.height = (DB.school.logoTinggi || 26) + 'mm';
    el.style.width = (DB.school.logoTinggi || 26) + 'mm';
    el.style.flexBasis = (DB.school.logoTinggi || 26) + 'mm';
  });
}

/* ---------------- preview & cetak ---------------- */
let previewTimer = null;
function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 90);
}

function renderPreview() {
  const stage = $('#stage');
  const s = activeSiswa();
  if (!s) { stage.innerHTML = '<p style="color:#64748b">Belum ada siswa.</p>'; return; }
  stage.style.zoom = 1;
  stage.innerHTML = ui.previewSemua
    ? halamanSiswaSemua(s).join('')
    : renderRapor(s, ensureRecord(s), DB.school);
  fitPages(stage);
  zoomStage();
  requestAnimationFrame(() => fitPages(stage, false));
  syncPreviewSelects();
}

function zoomStage() {
  const wrap = $('#stageWrap');
  const stage = $('#stage');
  if (!wrap || !stage) return;
  const pxWidth = 210 * 96 / 25.4;
  const avail = wrap.clientWidth - 44;
  const z = Math.max(0.25, Math.min(1.15, avail / pxWidth));
  stage.style.zoom = z;
}

function syncPreviewSelects() {
  const s = activeSiswa(); if (!s) return;
  const selS = $('#previewStudent');
  selS.innerHTML = DB.students.map(x =>
    '<option value="' + x.id + '"' + (x.id === s.id ? ' selected' : '') + '>' + esc(x.nama || '(tanpa nama)') + '</option>'
  ).join('');
  const recSel = $('#previewRecord');
  const keys = recList(s);
  const opsiSemua = '<option value="__semua__"' + (ui.previewSemua ? ' selected' : '') + '>Semua semester — rapor lengkap (' + keys.length + ' semester)</option>';
  recSel.innerHTML = opsiSemua + keys.map(k => {
    const [th, sm] = k.split('|');
    return '<option value="' + esc(k) + '"' + (!ui.previewSemua && k === s.aktif ? ' selected' : '') + '>' + esc(th + ' — ' + sm) + '</option>';
  }).join('');
  updatePrintInfo();
}

/* ---------------- pilihan cetak: siswa, kelas, semester ---------------- */
function pilihanSiswaCetak() {
  if (!ui.printSiswa) ui.printSiswa = new Set();
  return ui.printSiswa;
}

function pilihanSemesterCetak() {
  if (!ui.printSemester) ui.printSemester = new Set();
  return ui.printSemester;
}

function kelasDariSiswa(s) {
  const out = [];
  recList(s).forEach(k => {
    const v = String((s.records[k] || {}).kelas || '').trim();
    if (v && out.indexOf(v) < 0) out.push(v);
  });
  if (!out.length && s.diterimaKelas) out.push(String(s.diterimaKelas).trim());
  return out;
}

function daftarKelasCetak() {
  const out = [];
  DB.students.forEach(s => kelasDariSiswa(s).forEach(k => { if (out.indexOf(k) < 0) out.push(k); }));
  return out.sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
}

function daftarSemesterCetak() {
  const out = [];
  DB.students.forEach(s => recList(s).forEach(k => { if (out.indexOf(k) < 0) out.push(k); }));
  return out.sort();
}

function renderSiswaCetak() {
  const list = $('#printSiswaList');
  if (!list) return;
  const q = norm(($('#printSiswaCari') || {}).value || '');
  const dipilih = pilihanSiswaCetak();
  const tampil = DB.students.filter(s =>
    !q || norm(s.nama).indexOf(q) >= 0 || norm(s.nisn).indexOf(q) >= 0);
  list.innerHTML = tampil.length
    ? tampil.map(s => {
        const kelas = kelasDariSiswa(s).join(' / ');
        return '<label><input type="checkbox" value="' + esc(s.id) + '"' +
          (dipilih.has(s.id) ? ' checked' : '') + '><span>' +
          esc(s.nama || '(tanpa nama)') + (kelas ? ' · ' + esc(kelas) : '') + '</span></label>';
      }).join('')
    : '<span class="empty">Tidak ada siswa yang cocok.</span>';
  $('#printSiswaInfo').textContent = dipilih.size + ' dari ' + DB.students.length + ' siswa dipilih.';
}

function renderSemesterCetak() {
  const list = $('#printSemesterList');
  if (!list) return;
  const dipilih = pilihanSemesterCetak();
  const keys = daftarSemesterCetak();
  list.innerHTML = keys.length
    ? keys.map(k => {
        const [th, sm] = k.split('|');
        return '<label><input type="checkbox" value="' + esc(k) + '"' +
          (dipilih.has(k) ? ' checked' : '') + '><span>' + esc(th + ' — ' + sm) + '</span></label>';
      }).join('')
    : '<span class="empty">Belum ada semester. Isi nilai dulu di menu Input Nilai.</span>';
}

/* ---------------- tanggal pembagian rapor (per semester) ---------------- */
function teksTanggalRec(rec) {
  if (!rec) return '';
  const manual = String(rec.ttdTeks || '').trim();
  if (manual) return manual;
  if (rec.tanggal) return (String(rec.tempat || '').trim() ? String(rec.tempat).trim() + ', ' : '') + tanggalIndo(rec.tanggal);
  return '';
}

function renderTanggalCetak() {
  const list = $('#tglList');
  if (!list) return;
  const s = activeSiswa();
  const keys = s ? recList(s) : [];
  list.innerHTML = keys.length ? keys.map(k => {
    const rec = ensureRecord(s, k);
    const [th, sm] = k.split('|');
    const isi = teksTanggalRec(rec);
    return '<div class="tgl-row' + (k === s.aktif ? ' aktif' : '') + '">' +
      '<span class="lbl">' + esc(th + ' — ' + sm) + '</span>' +
      '<span class="isi' + (isi ? '' : ' kosong') + '">' + esc(isi || 'Belum diisi') + '</span>' +
      '<button class="btn btn-sm" type="button" data-tgl-lihat="' + esc(k) + '">Ubah</button>' +
    '</div>';
  }).join('') : '<span class="empty">Belum ada semester untuk siswa ini.</span>';
}

/* Buka satu semester: dipakai tombol “Ubah” di menu Cetak. */
function bukaSemester(k) {
  const s = activeSiswa();
  if (!s || !s.records[k]) return;
  s.aktif = k;
  ui.previewSemua = false;
  save();
  renderTanggalCetak(); syncPreviewSelects(); renderPreview();
  const btn = $('#nav button[data-tab="nilai"]');
  if (btn) btn.click();
  renderRecForm(); renderNilaiEditor(); renderEkskulForm();
  const inp = $('[data-rec="ttdTeks"]');
  if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center' }); }
}

function renderRecPick() {
  const box = $('#recPick');
  if (!box) return;
  const s = activeSiswa();
  if (!s) { box.innerHTML = '<div class="empty">Belum ada siswa.</div>'; return; }
  const keys = recList(s);
  if (keys.length && keys.indexOf(s.aktif) < 0) s.aktif = keys[keys.length - 1];
  box.innerHTML = keys.length ? keys.map(k => {
    const [th, sm] = k.split('|');
    const tgl = teksTanggalRec(ensureRecord(s, k));
    return '<div class="sem-row' + (k === s.aktif ? ' active' : '') + '">' +
      '<button type="button" data-buka="' + esc(k) + '"' + (k === s.aktif ? ' class="active"' : '') + '>' +
      '<span>' + esc(th + ' — ' + sm) + '</span>' +
      '<span class="st' + (tgl ? ' isi' : '') + '">' + esc(tgl || 'tanggal belum diisi') + '</span>' +
    '</button>' +
    '<button type="button" class="icon-btn sem-del" data-hapus-smt="' + esc(k) + '" title="Hapus semester ' + esc(th + ' — ' + sm) + ' dari siswa ini" aria-label="Hapus semester ' + esc(th + ' — ' + sm) + '">✕</button>' +
    '</div>';
  }).join('') : '<div class="empty">Belum ada semester. Klik “+ Semester berikutnya”.</div>';
}

/* Semester berikutnya: Ganjil → Genap, Genap → Ganjil tahun berikutnya. */
function semesterBerikut(k) {
  const [th, sm] = String(k || '').split('|');
  const a = String(th || '').match(/^(\d{4})\s*[\/\-]\s*(\d{4})$/);
  if (!a) return '';
  return sm === 'Genap'
    ? (Number(a[1]) + 1) + '/' + (Number(a[2]) + 1) + '|Ganjil'
    : a[1] + '/' + a[2] + '|Genap';
}

/* Buka semester tanpa pindah menu. */
function openSemester(k) {
  const s = activeSiswa();
  if (!s || !s.records[k]) return;
  s.aktif = k;
  ui.previewSemua = false;
  save();
  renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview();
  syncPreviewSelects(); renderTanggalCetak();
}

function syncPrintControls() {
  if (!$('#printScope')) return;

  const selKelas = $('#printKelas');
  const kelasLama = selKelas.value;
  const kelasList = daftarKelasCetak();
  selKelas.innerHTML = kelasList.length
    ? kelasList.map(k => '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>').join('')
    : '<option value="">(belum ada kelas)</option>';
  if (kelasList.indexOf(kelasLama) >= 0) selKelas.value = kelasLama;

  const scope = $('#printScope').value;
  const mode = $('#printSemester').value;
  $('#printSiswaWrap').hidden = scope !== 'pilih';
  $('#printKelasWrap').hidden = scope !== 'kelas';
  $('#printSemesterWrap').hidden = mode !== 'pilih';

  if (scope === 'pilih') renderSiswaCetak();
  if (mode === 'pilih') renderSemesterCetak();
  updatePrintInfo();
}

function printJobs() {
  const scope = $('#printScope').value;
  const mode = $('#printSemester').value;
  const kelas = $('#printKelas').value;
  const dipilihSiswa = pilihanSiswaCetak();
  const dipilihSemester = pilihanSemesterCetak();

  let list;
  if (scope === 'active') list = [activeSiswa()].filter(Boolean);
  else if (scope === 'pilih') list = DB.students.filter(s => dipilihSiswa.has(s.id));
  else if (scope === 'kelas') list = DB.students.filter(s => kelasDariSiswa(s).indexOf(kelas) >= 0);
  else list = DB.students.slice();

  const out = [];
  list.forEach(s => {
    const semua = recList(s);
    let keys;
    if (mode === 'aktif') {
      ensureRecord(s);
      const cocok = scope === 'kelas'
        ? semua.filter(k => String((s.records[k] || {}).kelas || '').trim() === kelas)
        : [];
      keys = cocok.length ? [cocok[cocok.length - 1]] : [s.aktif];
    } else if (mode === 'semua') {
      const cocok = scope === 'kelas'
        ? semua.filter(k => String((s.records[k] || {}).kelas || '').trim() === kelas)
        : semua;
      keys = cocok.length ? cocok : semua;
    } else {
      keys = semua.filter(k => dipilihSemester.has(k));
    }
    keys.forEach(k => out.push({ siswa: s, key: k }));
  });
  return out;
}

/* posisi cover: 'awal' = sekali per siswa, 'tidak' = tanpa cover, 'tiap' = tiap semester */
function caraCover() {
  const el = $('#printCover');
  return (el && el.value) || 'awal';
}

/* bagian rapor yang dicetak (identitas, diri, nilai, ekskul) */
function pilihanBagianCetak() {
  const set = new Set();
  $$('#printBagian input[type="checkbox"]').forEach(cb => { if (cb.checked) set.add(cb.value); });
  return set;
}

/* susun halaman: cover sekali per siswa, lalu halaman per semester */
function halamanCetak() {
  const jobs = printJobs();
  const bagian = pilihanBagianCetak();
  const grup = [];
  jobs.forEach(j => {
    let g = grup.find(x => x.siswa.id === j.siswa.id);
    if (!g) { g = { siswa: j.siswa, keys: [] }; grup.push(g); }
    g.keys.push(j.key);
  });

  const cara = caraCover();
  const pages = [];
  grup.forEach(g => {
    const paket = g.siswa.paket || 'A';
    const sampul = () => halamanSampul(g.siswa, ensureRecord(g.siswa, g.keys[0]), DB.school, paket);
    if (cara === 'awal' && g.keys.length) pages.push(sampul());

    /* Bila beberapa semester dicetak: identitas sekolah dan keterangan diri
       cukup sekali di awal siswa, tidak diulang di tengah tiap semester. */
    const banyakSemester = g.keys.length > 1;
    const recAwal = g.keys.length ? ensureRecord(g.siswa, g.keys[0]) : null;
    if (banyakSemester && recAwal) {
      if (bagian.has('identitas')) pages.push(halamanIdentitasSekolah(g.siswa, recAwal, DB.school, paket));
      if (bagian.has('diri')) pages.push(halamanKeteranganDiri(g.siswa, recAwal, DB.school, paket));
    }

    g.keys.forEach(k => {
      const rec = ensureRecord(g.siswa, k);
      if (cara === 'tiap') pages.push(sampul());
      if (!banyakSemester) {
        if (bagian.has('identitas')) pages.push(halamanIdentitasSekolah(g.siswa, rec, DB.school, paket));
        if (bagian.has('diri')) pages.push(halamanKeteranganDiri(g.siswa, rec, DB.school, paket));
      }
      if (bagian.has('nilai')) pages.push(halamanLembarIsi(g.siswa, rec, DB.school, paket));
      if (bagian.has('ekskul')) pages.push(halamanEkstrakurikuler(g.siswa, rec, DB.school, paket));
    });
  });
  return { pages, grup, bagian };
}

/* semua halaman satu siswa: cover + identitas sekali, lalu nilai tiap semester */
function halamanSiswaSemua(s) {
  const paket = s.paket || 'A';
  const keys = recList(s);
  const out = [];
  if (!keys.length) return [renderRapor(s, ensureRecord(s), DB.school)];
  out.push(halamanSampul(s, ensureRecord(s, keys[0]), DB.school, paket));
  /* identitas sekolah & keterangan diri sekali di awal, bukan tiap semester */
  if (keys.length > 1) {
    const awal = ensureRecord(s, keys[0]);
    out.push(halamanIdentitasSekolah(s, awal, DB.school, paket));
    out.push(halamanKeteranganDiri(s, awal, DB.school, paket));
  }
  keys.forEach(k => {
    const rec = ensureRecord(s, k);
    if (keys.length === 1) {
      out.push(halamanIdentitasSekolah(s, rec, DB.school, paket));
      out.push(halamanKeteranganDiri(s, rec, DB.school, paket));
    }
    out.push(halamanLembarIsi(s, rec, DB.school, paket));
    out.push(halamanEkstrakurikuler(s, rec, DB.school, paket));
  });
  return out;
}

/* cetak apa yang tampil di pratinjau */
function doPrintPreview() {
  const s = activeSiswa();
  if (!s) { toast('Belum ada siswa.', 'err'); return; }
  const pages = ui.previewSemua ? halamanSiswaSemua(s) : null;
  if (!pages) { doPrint(); return; }
  const root = $('#printRoot');
  root.innerHTML = pages.join('');
  fitPages(root);
  setTimeout(() => window.print(), 120);
}

function updatePrintInfo() {
  const el = $('#printInfo');
  if (!el) return;
  const mode = $('#printSemester').value;
  const jobs = printJobs();
  const jumlahSiswa = new Set(jobs.map(j => j.siswa.id)).size;
  const jumlahSm = new Set(jobs.map(j => j.key)).size;

  if (!jobs.length) {
    el.className = 'status';
    const kosong = (mode === 'pilih' && !pilihanSemesterCetak().size)
      || ($('#printScope').value === 'pilih' && !pilihanSiswaCetak().size);
    el.textContent = kosong
      ? 'Centang siswa dan semester yang ingin dicetak.'
      : 'Belum ada rapor yang cocok dengan pilihan ini.';
    return;
  }
  const { pages, bagian } = halamanCetak();
  if (!bagian.size) {
    el.className = 'status warn';
    el.textContent = 'Centang minimal satu bagian rapor yang ingin dicetak.';
    return;
  }
  el.className = 'status ok';
  const teksCover = caraCover() === 'tidak' ? 'tanpa cover'
    : caraCover() === 'tiap' ? 'cover tiap semester' : 'cover 1× per siswa';
  const teksIdent = jobs.length > jumlahSiswa
    ? 'identitas 1× per siswa' : null;
  el.textContent = 'Siap mencetak ' + jumlahSiswa + ' siswa · ' + jumlahSm + ' semester · ' +
    pages.length + ' halaman A4 (' + [teksCover, teksIdent].filter(Boolean).join(', ') + ').';
}

function doPrint() {
  const { pages, bagian } = halamanCetak();
  if (!bagian.size) { toast('Centang dulu bagian rapor yang ingin dicetak.', 'err'); return; }
  if (!pages.length) { toast('Belum ada rapor yang cocok dengan pilihan cetak.', 'err'); return; }
  const root = $('#printRoot');
  root.innerHTML = pages.join('');
  fitPages(root);
  setTimeout(() => window.print(), 120);
}

/* =========================================================
   COPAS DATA
   ========================================================= */
function parseTabel(text) {
  return text.replace(/\r/g, '').split('\n')
    .filter(l => l.trim() !== '')
    .map(line => {
      if (line.includes('\t')) return line.split('\t').map(c => c.trim());
      if (/[;|]/.test(line)) return line.split(/[;|]/).map(c => c.trim());
      if (/^[\s\d.,-]+$/.test(line)) return line.trim().split(/\s+/);
      return [line.trim()];
    });
}

const ALIAS = {
  pabp: ['pabp', 'agama', 'pendidikanagama', 'agamedanbudipekerti'],
  ppkn: ['ppkn', 'pkn', 'pancasila', 'pendidikanpancasila', 'kewarganegaraan'],
  bindo: ['bindo', 'bahasaindonesia'],
  mat: ['mat', 'matematika'],
  ipa: ['ipa', 'ilmupengetahuanalam', 'pengetahuanalam'],
  ips: ['ips', 'ilmupengetahuansosial', 'pengetahuansosial'],
  bing: ['bing', 'bahasainggris', 'inggris'],
  sejarah: ['sejarah', 'sejarahindonesia'],
  matpem: ['matpem', 'matematikapeminatan'],
  fisika: ['fisika'],
  kimia: ['kimia'],
  biologi: ['biologi'],
  ekonomi: ['ekonomi'],
  sosiologi: ['sosiologi'],
  geografi: ['geografi'],
  sejarahpem: ['sejarahpeminatan'],
  sbk: ['sbk', 'senibudaya', 'senibudayadanketerampilan'],
  pjok: ['pjok', 'penjas', 'jasmani', 'olahraga'],
  prakarya: ['prakarya', 'prakaryadankewirausahaan'],
  mancakrida: ['mancakrida', 'kunjunganmuseum', 'outbond', 'outingclass', 'publicspeaking', 'publicspeakingpemberdayaan', 'pemberdayaan'],
  ketpilihan: ['keterampilanpilihan', 'olahkata', 'wordprocessing', 'tik', 'teknologiinformasi', 'teknologiinformasidankomunikasi', 'hantaran'],
};

function matchMapel(cell, list) {
  const n = norm(cell);
  if (!n) return null;
  for (const m of list) if (norm(m.nama) === n) return m.key;
  for (const m of list) {
    const al = ALIAS[m.key] || [];
    if (al.some(a => a === n) && n.length >= 2) return m.key;
  }
  // nama panjang sebagian
  let best = null, bestLen = 0;
  for (const m of list) {
    const mn = norm(m.nama);
    if (n.length >= 4 && (mn.includes(n) || n.includes(mn))) {
      const l = Math.min(mn.length, n.length);
      if (l > bestLen) { best = m.key; bestLen = l; }
    }
  }
  return best;
}

function numOf(v) {
  const s = String(v == null ? '' : v).replace(',', '.').trim();
  if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return (n >= 0 && n <= 100) ? n : null;
}
/* ---------------- tempel nilai: tabel seperti Excel ---------------- */
function renderPasteGrid() {
  const grid = $('#pasteGrid');
  if (!grid) return;
  const sel = $('#pasteSemester');
  const sem = sel && sel.value === 'Genap' ? 'Genap' : 'Ganjil';
  const th = tahunSekarang();
  const paket = paketAktifApp();
  const mapel = daftarMapel(paket);
  const kelasPaket = PAKET[paket].kelasList.map(String);

  /* pilihan kelas: kelas paket ini + kelas lain yang sudah dipakai (siswa pindahan) */
  const kelasAda = new Set(kelasPaket);
  DB.students.forEach(s => { const k = String(kelasSiswa(s) || '').trim(); if (k) kelasAda.add(k); });
  const daftarKelas = Array.from(kelasAda);
  const selKelas = $('#pasteKelas');
  if (selKelas) {
    const lama = selKelas.value;
    selKelas.innerHTML = '<option value="">Semua kelas</option>' +
      daftarKelas.map(k => '<option value="' + esc(k) + '">Kelas ' + esc(k) + '</option>').join('');
    if (daftarKelas.indexOf(lama) >= 0) selKelas.value = lama;
  }
  const listKelas = $('#pasteKelasList');
  if (listKelas) listKelas.innerHTML = daftarKelas.map(k => '<option value="' + esc(k) + '"></option>').join('');
  const filter = selKelas ? selKelas.value : '';

  const head = '<thead><tr><th class="col-no">No</th><th>NISN</th><th>Nama</th><th>Kelas</th>' +
    mapel.map(m => '<th title="' + esc(m.nama) + '">' + esc(labelMapel(m)) + '</th>').join('') +
    '</tr></thead>';
  const tampil = DB.students.filter(s => {
    if (!filter) return true;
    const r = recDari(s, th, sem);
    return String((r && r.kelas) || kelasSiswa(s)) === String(filter);
  });
  const badan = tampil.map((s, i) => {
    const rec = recDari(s, th, sem);
    const kelas = (rec && rec.kelas) || kelasSiswa(s);
    return '<tr data-id="' + s.id + '">' +
      '<td class="col-no"><span>' + (i + 1) + '</span></td>' +
      '<td><input data-paste="nisn" value="' + esc(s.nisn || '') + '"></td>' +
      '<td><input data-paste="nama" value="' + esc(s.nama || '') + '"></td>' +
      '<td><input data-paste="kelas" list="pasteKelasList" value="' + esc(kelas) + '" placeholder="—"></td>' +
      mapel.map(m => '<td><input class="num" data-paste="nilai" data-key="' + m.key + '" value="' +
        esc(rec && rec.nilai[m.key] != null ? rec.nilai[m.key] : '') + '"></td>').join('') +
      '</tr>';
  }).join('');
  grid.innerHTML = head + '<tbody>' + badan + '</tbody>';
  grid.dataset.semester = sem;
  const info = $('#pasteTahunInfo');
  if (info) info.textContent = 'Tahun pelajaran ' + th + (filter ? ' · kelas ' + filter : '');
  for (let i = 0; i < 3; i++) tambahBarisPaste();
}

function nomorPaste() {
  const body = $('#pasteGrid tbody');
  if (!body) return;
  Array.from(body.rows).forEach((tr, i) => {
    const no = tr.querySelector('.col-no span');
    if (no) no.textContent = i + 1;
  });
}

function tambahBarisPaste() {
  const grid = $('#pasteGrid');
  if (!grid || !grid.tBodies[0]) return null;
  const mapel = daftarMapel(paketAktifApp());
  const kelasIsi = $('#pasteKelas') ? $('#pasteKelas').value : '';
  const tr = document.createElement('tr');
  tr.innerHTML = '<td class="col-no"><span></span></td>' +
    '<td><input data-paste="nisn" value=""></td>' +
    '<td><input data-paste="nama" value=""></td>' +
    '<td><input data-paste="kelas" list="pasteKelasList" value="' + esc(kelasIsi) + '" placeholder="—"></td>' +
    mapel.map(m => '<td><input class="num" data-paste="nilai" data-key="' + m.key + '" value=""></td>').join('');
  grid.tBodies[0].appendChild(tr);
  nomorPaste();
  return tr;
}

/* Tempel teks dari Excel mulai dari satu sel: turun ke baris, melebar ke kolom. */
function isiBlokPaste(text, input) {
  const grid = $('#pasteGrid');
  const body = grid && grid.tBodies[0];
  if (!body || !input) return 0;
  const baris = text.replace(/\r/g, '').split('\n').filter(l => l.trim() !== '');
  if (!baris.length) return 0;
  const blok = baris.map(l => l.split('\t'));
  const mulaiBaris = input.closest('tr').rowIndex - 1;
  const mulaiKolom = input.closest('td').cellIndex;
  let jumlah = 0;
  blok.forEach((sel, r) => {
    while (body.rows.length <= mulaiBaris + r) tambahBarisPaste();
    const tr = body.rows[mulaiBaris + r];
    if (!tr) return;
    sel.forEach((teks, c) => {
      const td = tr.cells[mulaiKolom + c];
      const inp = td && td.querySelector('input[data-paste]');
      if (!inp) return;
      inp.value = String(teks == null ? '' : teks).trim();
      jumlah++;
    });
  });
  nomorPaste();
  const selesai = body.rows[mulaiBaris + blok.length];
  if (selesai && selesai.cells[mulaiKolom]) selesai.cells[mulaiKolom].querySelector('input').focus();
  return jumlah;
}

function tempelKeGrid(e) {
  const inp = e.target.closest('input[data-paste]');
  if (!inp) return;
  const teks = (e.clipboardData || window.clipboardData).getData('text');
  if (!teks) return;
  e.preventDefault();
  const jumlah = isiBlokPaste(teks, inp);
  const status = $('#statusNilai');
  if (status && jumlah) {
    status.className = 'status warn';
    status.textContent = jumlah + ' sel terisi dari tempelan. Klik "Terapkan & Simpan" untuk menyimpan.';
  }
}

function terapkanPasteNilai() {
  const status = $('#statusNilai');
  const grid = $('#pasteGrid');
  if (!status || !grid || !grid.tBodies[0]) return;
  const sem = grid.dataset.semester === 'Genap' ? 'Genap' : 'Ganjil';
  const th = tahunSekarang();
  let baru = 0, ubah = 0, nilaiBaru = 0, kelasBaru = 0, lewat = 0;

  Array.from(grid.tBodies[0].rows).forEach(tr => {
    const inpNama = tr.querySelector('[data-paste="nama"]');
    const inpNisn = tr.querySelector('[data-paste="nisn"]');
    const inpKelas = tr.querySelector('[data-paste="kelas"]');
    const nama = inpNama ? inpNama.value.trim() : '';
    const nisn = inpNisn ? inpNisn.value.replace(/\D/g, '') : '';
    const kelas = inpKelas ? inpKelas.value.trim() : '';
    if (!nama && !nisn) return;

    let st = tr.dataset.id ? DB.students.find(x => x.id === tr.dataset.id) : null;
    if (!st) st = cariSiswaDraft(nisn, nama, '');
    const siswaLama = !!st;
    if (!st) {
      if (!nama) return;
      st = buatSiswaBaru();
      baru++;
    }
    tr.dataset.id = st.id;
    if (nama) st.nama = nama;
    if (nisn) st.nisn = nisn;

    const recLama = recDari(st, th, sem);
    if (kelas) {
      const kelasLama = (recLama && recLama.kelas) || kelasSiswa(st);
      if (siswaLama && String(kelasLama) !== kelas) kelasBaru++;
      st.kelas = kelas;
      if (!st.diterimaKelas) st.diterimaKelas = kelas;
      const rec = ensureRecord(st, th + '|' + sem);
      rec.kelas = kelas;
      if (!rec.tingkatanManual || !rec.tingkatan) {
        rec.tingkatan = tingkatanDariKelas(kelas) || rec.tingkatan || PAKET[paketAktifApp()].tingkatan;
        rec.tingkatanManual = false;
      }
    }
    let terisi = 0;
    tr.querySelectorAll('input[data-paste="nilai"]').forEach(inp => {
      const teks = inp.value.trim();
      if (!teks) return;
      const v = numOf(teks);
      if (v === null) { lewat++; return; }
      const lama = recLama && recLama.nilai ? recLama.nilai[inp.dataset.key] : null;
      if (lama === v) return; // sudah tersimpan: tidak dihitung ulang
      ensureRecord(st, th + '|' + sem).nilai[inp.dataset.key] = v;
      nilaiBaru++; terisi++;
    });
    if (terisi) {
      ubah++;
      if (!st.aktif) st.aktif = th + '|' + sem;
    }
  });

  if (!baru && !ubah && !kelasBaru) {
    status.className = 'status warn';
    status.textContent = 'Tidak ada data baru. Data yang tampil sudah tersimpan.';
    return;
  }
  save();
  renderAll();
  const bagian = [];
  if (baru) bagian.push(baru + ' siswa baru');
  if (ubah) bagian.push(ubah + ' siswa diisi');
  if (kelasBaru) bagian.push(kelasBaru + ' kelas diperbarui');
  if (nilaiBaru) bagian.push(nilaiBaru + ' nilai');
  status.className = 'status ok';
  status.textContent = 'Tersimpan — ' + bagian.join(', ') + ' (' + th + ' ' + sem + ').' +
    (lewat ? ' ' + lewat + ' nilai dilewati (harus angka 0-100).' : '');
  toast('Nilai tersimpan.', 'ok');
}

/* ---------------- capaian bersama semua siswa ---------------- */
function renderCapaianUmum() {
  const wadah = $('#capaianUmumWrap');
  if (!wadah) return;
  const paket = paketAktifApp();
  const c = PAKET[paket];
  const selKelas = $('#capUmumKelas');
  const selSem = $('#capUmumSem');
  if (selKelas && !selKelas.dataset.siap) {
    selKelas.innerHTML = c.kelasList.map(k => '<option>' + esc(k) + '</option>').join('');
    const rec = activeRec();
    if (rec && rec.kelas != null && c.kelasList.map(String).indexOf(String(rec.kelas)) >= 0) {
      selKelas.value = String(rec.kelas);
    }
    if (selSem && rec && rec.semester) selSem.value = rec.semester;
    selKelas.dataset.siap = '1';
  }
  const kelas = selKelas ? selKelas.value : '';
  const sem = selSem ? selSem.value : 'Ganjil';
  const g = (DB.capaianUmum || {})[kunciCapaianUmum(kelas, sem)] || {};
  const list = daftarMapel(paket);
  wadah.innerHTML = '<table class="nilai-table"><thead><tr>' +
    '<th>Mata Pelajaran</th><th>Capaian untuk semua siswa</th></tr></thead><tbody>' +
    list.map(m => '<tr><td>' + esc(m.nama) + '</td><td>' +
      '<textarea data-capum="' + m.key + '" placeholder="' + esc(capaianBawaan(paket, m.key, kelas, sem) || 'Contoh: mampu menganalisis...') + '">' +
      esc(g[m.key] ? denganAwalanPesertaDidik(g[m.key]) : '') + '</textarea></td></tr>').join('') +
    '</tbody></table>';
  const info = $('#capaianUmumInfo');
  if (info) info.textContent = 'Kelas ' + kelas + ' — semester ' + sem + ': ' + list.length + ' mata pelajaran.';
}

function simpanCapaianUmum() {
  const status = $('#statusCapaianUmum');
  const kelas = $('#capUmumKelas') ? $('#capUmumKelas').value : '';
  const sem = $('#capUmumSem') ? $('#capUmumSem').value : 'Ganjil';
  if (!kelas) {
    if (status) { status.className = 'status err'; status.textContent = 'Pilih kelas dulu.'; }
    return;
  }
  const paket = paketAktifApp();
  if (!DB.capaianUmum) DB.capaianUmum = {};
  const kunci = kunciCapaianUmum(kelas, sem);
  const lama = DB.capaianUmum[kunci] || {};
  const isi = {};
  $$('#capaianUmumWrap [data-capum]').forEach(el => {
    const t = denganAwalanPesertaDidik(el.value);
    if (t) isi[el.dataset.capum] = t;
  });
  /* isian lama yang sama dengan capaian bersama dibuang, supaya siswa
     ikut memakai kalimat baru (isian siswa yang berbeda tetap aman) */
  let ikutUbah = 0;
  DB.students.forEach(st => {
    Object.keys(st.records || {}).forEach(k => {
      const rec = ensureRecord(st, k);
      if (kunciCapaianUmum(rec.kelas, rec.semester) !== kunci) return;
      ensureRecord(st);
      Object.keys(rec.capaian || {}).forEach(mk => {
        const teksLama = lama[mk] || '';
        const teksSiswa = String(rec.capaian[mk] == null ? '' : rec.capaian[mk]).trim();
        if (teksLama && teksSiswa === denganAwalanPesertaDidik(teksLama)) {
          delete rec.capaian[mk];
          ikutUbah++;
        }
      });
    });
  });
  if (Object.keys(isi).length) DB.capaianUmum[kunci] = isi;
  else delete DB.capaianUmum[kunci];
  save();
  renderNilaiEditor(); renderPreview();
  const jumlah = Object.keys(isi).length;
  if (status) {
    status.className = 'status ' + (jumlah ? 'ok' : 'warn');
    status.textContent = jumlah
      ? jumlah + ' capaian disimpan untuk kelas ' + kelas + ' semester ' + sem + '. Semua siswa memakai kalimat ini.'
      : 'Capaian kelas ' + kelas + ' semester ' + sem + ' dikosongkan.';
  }
  toast('Capaian bersama disimpan.', 'ok');
}

function kosongkanCapaianUmum() {
  const kelas = $('#capUmumKelas') ? $('#capUmumKelas').value : '';
  const sem = $('#capUmumSem') ? $('#capUmumSem').value : 'Ganjil';
  if (!kelas) return;
  if (!confirm('Kosongkan capaian bersama kelas ' + kelas + ' semester ' + sem + '?')) return;
  if (DB.capaianUmum) delete DB.capaianUmum[kunciCapaianUmum(kelas, sem)];
  save();
  renderCapaianUmum(); renderNilaiEditor(); renderPreview();
  const status = $('#statusCapaianUmum');
  if (status) { status.className = 'status warn'; status.textContent = 'Capaian bersama kelas ' + kelas + ' semester ' + sem + ' dikosongkan.'; }
}

function applyCapaian() {
  const s = activeSiswa();
  const status = $('#statusCapaian');
  if (!s) { status.className = 'status err'; status.textContent = 'Pilih siswa dulu.'; return; }
  const rec = ensureRecord(s);
  const list = daftarMapel(paketOf(s));
  const rows = parseTabel($('#pasteCapaian').value);
  if (!rows.length) { status.className = 'status err'; status.textContent = 'Kotak masih kosong.'; return; }

  let dipakai = 0;
  rows.forEach(row => {
    if (row.length < 2) return;
    const key = matchMapel(row[0], list);
    if (!key) return;
    const teks = row.slice(1).join(' ').trim();
    if (!teks) return;
    rec.capaian[key] = teks;
    dipakai++;
  });
  save(); renderNilaiEditor(); renderPreview();
  status.className = 'status ' + (dipakai ? 'ok' : 'err');
  status.textContent = dipakai ? dipakai + ' capaian kompetensi dimuat.' : 'Nama mapel tidak dikenali. Sertakan nama mapel di kolom pertama.';
}

/* --- identitas: label : isi --- */
const ID_LABEL = [
  [/^(namapesertadidik|nama|namasiswa)$/, 'nama'],
  [/^(nomorindukpesertadidik|nipd|nis|nomorinduk)$/, 'nipd'],
  [/^(nisn)$/, 'nisn'],
  [/^(tempatlahir|tempat)$/, 'tempatLahir'],
  [/^(tanggallahir|tgl|tgllahir)$/, 'tanggalLahir'],
  [/^(jeniskelamin|jk)$/, 'jenisKelamin'],
  [/^(agama)$/, 'agama'],
  [/^(anakke)$/, 'anakKe'],
  [/^(alamatpesertadidik|alamat|alamatsiswa)$/, 'alamat'],
  [/^(telepon|telp|hp|nomorhp)$/, 'telepon'],
  [/^(diterimadisekolahinidikelas|diterimadikelas|kelasawal)$/, 'diterimaKelas'],
  [/^(diterimapada|diterimatanggal|tanggalditerima)$/, 'diterimaTanggal'],
  [/^(namaayah|ayah)$/, 'ayah'],
  [/^(namaibu|ibu)$/, 'ibu'],
  [/^(pekerjaanayah)$/, 'pekerjaanAyah'],
  [/^(pekerjaanibu)$/, 'pekerjaanIbu'],
  [/^(namawali|wali)$/, 'wali'],
  [/^(pekerjaanwali)$/, 'pekerjaanWali'],
  [/^(norapor|norapot)$/, 'noRapor'],
  [/^(diterimasebagai)$/, 'diterimaSebagai'],
];

function parseTanggalLahir(txt) {
  const t = String(txt || '').trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})$/);
  if (m) return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  const bulanIdx = NAMA_BULAN.findIndex(b => new RegExp(b, 'i').test(t));
  m = t.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (m) {
    const bi = NAMA_BULAN.findIndex(b => norm(b) === norm(m[2]));
    if (bi >= 0) return m[3] + '-' + String(bi + 1).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  }
  return '';
}

function applyIdentitas() {
  const s = activeSiswa();
  const status = $('#statusIdentitas');
  if (!s) { status.className = 'status err'; status.textContent = 'Pilih siswa dulu.'; return; }
  const text = $('#pasteIdentitas').value;
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
  let dipakai = 0;

  lines.forEach(line => {
    const idx = line.indexOf(':');
    if (idx < 0) return;
    const label = norm(line.slice(0, idx));
    let value = line.slice(idx + 1).trim();
    if (!label || !value) return;
    if (/^diterimadisekolahini/.test(label)) {
      const mk = value.match(/kelas\s+([IVX]+)/i);
      const mt = value.match(/tanggal\s+([0-9]{1,2}\s+[A-Za-z]+\s+[0-9]{4})/i);
      if (mk) { s.diterimaKelas = mk[1].toUpperCase(); dipakai++; }
      if (mt) { s.diterimaTanggal = parseTanggalLahir(mt[1]); dipakai++; }
      const ms = value.match(/sebagai\s+([A-Za-z ]+?)\s*$/i);
      if (ms && ms[1].trim()) { s.diterimaSebagai = ms[1].trim(); dipakai++; }
      return;
    }
    const found = ID_LABEL.find(([re]) => re.test(label));
    if (!found || !found[1]) return;
    const key = found[1];
    if (key === 'tanggalLahir' || key === 'diterimaTanggal') value = parseTanggalLahir(value) || value;
    if (key === 'jenisKelamin') value = /^p/i.test(value) ? 'Perempuan' : 'Laki-laki';
    if (key === 'agama') {
      const a = AGAMA.find(x => norm(x) === norm(value));
      value = a || value;
    }
    s[key] = value;
    dipakai++;
  });

  save(); renderSiswaForm(); renderSiswaList(); renderPreview();
  status.className = 'status ' + (dipakai ? 'ok' : 'err');
  status.textContent = dipakai ? dipakai + ' kolom identitas dimuat ke ' + (s.nama || 'siswa') + '.' : 'Format tidak dikenali. Gunakan “Label : isi” per baris.';
}

/* =========================================================
   DRAFT CSV — format daftar nilai (No, NIS, NISN, Nama, mapel x Ganjil/Genap)
   ========================================================= */
function csvCell(v) {
  const s = String(v == null ? '' : v);
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* pisah satu baris CSV dengan tanda kutip */
function csvBaris(line, delim) {
  const out = [];
  let cur = '', kutip = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (kutip) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') kutip = false;
      else cur += ch;
    } else if (ch === '"') kutip = true;
    else if (ch === delim) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function bacaTabelTeks(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const isi = lines.filter(l => l.trim() !== '');
  if (!isi.length) return [];
  const head = isi[0];
  const delim = (head.split('\t').length > head.split(';').length && head.includes('\t')) ? '\t'
    : (head.split(';').length >= head.split(',').length ? ';' : ',');
  return lines.map(l => l.trim() === '' ? [] : csvBaris(l, delim));
}

function barisKosong(row) {
  return !row || row.every(c => String(c == null ? '' : c).trim() === '');
}

function recDari(siswa, tahun, semester) {
  return (siswa.records || {})[tahun + '|' + semester] || null;
}

function paketAktifApp() {
  const s = activeSiswa();
  return PAKET_APP || (s ? paketOf(s) : 'A');
}

function buatSiswaBaru() {
  const s = {
    id: 's' + Date.now() + Math.floor(Math.random() * 1000),
    noRapor: String(DB.students.length + 1),
    nama: '', nipd: '', nisn: '', tempatLahir: '', tanggalLahir: '',
    jenisKelamin: 'Perempuan', agama: 'Islam', anakKe: '', alamat: '', telepon: '',
    diterimaKelas: '', diterimaTanggal: '', diterimaSebagai: 'Peserta Didik',
    ayah: '', ibu: '', pekerjaanAyah: '', pekerjaanIbu: '', wali: '-', pekerjaanWali: '-',
    paket: PAKET_APP || (activeSiswa() && activeSiswa().paket) || 'A', foto: '', records: {},
  };
  DB.students.push(s);
  return s;
}

/* =========================================================
   EXCEL PENUH — unduh & unggah satu berkas (4 tab)
   ========================================================= */
const SHEET = { siswa: 'Data Siswa', nilai: 'Daftar Nilai', nilai6: 'Nilai 6 Semester', nilaiAlt: 'Nilai', capaian: 'Capaian', kkm: 'KKM', petunjuk: 'Petunjuk' };

function xlsxSiap() { return typeof XLSX !== 'undefined'; }

function tahunSekarang() {
  const s = activeSiswa();
  const rec = s ? ensureRecord(s) : null;
  return (rec && rec.tahun) || '2025/2026';
}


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

function tambahSheet(wb, nama, rows, cols, filterRef, merges) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  if (cols) ws['!cols'] = cols;
  if (filterRef) ws['!autofilter'] = { ref: filterRef }; // tombol filter di baris judul
  if (merges && merges.length) ws['!merges'] = merges; // judul mapel digabung
  XLSX.utils.book_append_sheet(wb, ws, nama);
  return ws;
}

/* ---------------- semester otomatis (6 semester / 1 angkatan) ---------------- */

/* "2023/2024" + 1 → "2024/2025" */
function tahunTambah(tahun, langkah) {
  const m = String(tahun || '').match(/(\d{4})\s*\/\s*(\d{4})/);
  if (!m) return tahun;
  return (Number(m[1]) + langkah) + '/' + (Number(m[2]) + langkah);
}

/* Kelas naik satu tingkat: X → XI, IV → V. Kelas di luar daftar tidak diubah. */
function kelasKe(paket, kelas, langkah) {
  const arr = (PAKET[paket] || PAKET.A).kelasList;
  const teks = String(kelas || '').trim().toUpperCase();
  let idx = arr.indexOf(teks);
  if (idx < 0) {
    const tk = Number(tingkatanDariKelas(teks) || teks);
    if (tk) idx = arr.findIndex(k => ROMAN.indexOf(k) === tk);
  }
  if (idx < 0) return kelas;
  return arr[Math.min(arr.length - 1, idx + langkah)];
}

/* Jumlah kolom semester pada draf Excel (6 atau 12). */
function jumlahSemesterDraf() {
  const sel = $('#draftSemester');
  const n = sel ? parseInt(sel.value, 10) : 6;
  return n === 12 ? 12 : 6;
}

/* Semester 1 = Ganjil tahun awal, 2 = Genap, 3 = Ganjil tahun berikutnya, dst.
   Kelas naik satu tingkat setiap dua semester (satu tahun). */
function rencanaSemester(st, tahunAwal, jumlah) {
  const paket = paketOf(st);
  const keys = recList(st);
  const dasarTh = (String(tahunAwal || '').match(/\d{4}\s*\/\s*\d{4}/)) ? tahunAwal : (keys.length ? keys[0].split('|')[0] : tahunSekarang());
  const recDasar = recDari(st, dasarTh, 'Ganjil') || recDari(st, dasarTh, 'Genap');
  const dasarKelas = (recDasar && recDasar.kelas) || kelasSiswa(st);
  const out = [];
  for (let k = 1; k <= jumlah; k++) {
    const langkah = Math.floor((k - 1) / 2);
    const th = tahunTambah(dasarTh, langkah);
    const sem = (k % 2 === 1) ? 'Ganjil' : 'Genap';
    const ada = recDari(st, th, sem);
    out.push({ k, tahun: th, semester: sem, kelas: (ada && ada.kelas) || kelasKe(paket, dasarKelas, langkah) });
  }
  return out;
}

/* NISN, NIPD, Nama, dan Kelas di tab lain mengikuti tab Data Siswa (isi sekali saja).
   t.kolom = pasangan [kolom di tab ini, kolom di Data Siswa]. */
const TAUTAN_NILAI = [['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'F'], ['G', 'G']];
const TAUTAN_NILAI6 = [['B', 'B'], ['C', 'C'], ['D', 'D'], ['E', 'F']];
/* Nilai awal tiap sel tautan, supaya tetap benar walau aplikasi HP tidak menghitung rumus. */
function nilaiSelSiswa(st, kol) {
  if (!st) return '';
  if (kol === 'B') return st.nisn || '';
  if (kol === 'C') return st.nipd || '';
  if (kol === 'D') return st.nama || '';
  if (kol === 'F') return kelasSiswa(st);
  if (kol === 'G') return tingkatanSiswa(st);
  return '';
}
function tautkanSiswa(ws, daftar) {
  if (!ws) return;
  daftar.forEach(t => {
    const src = 5 + t.i;
    (t.kolom || [['B', 'B'], ['C', 'C'], ['D', 'D']]).forEach(p => {
      ws[p[0] + t.r] = { t: 's', f: "'Data Siswa'!" + p[1] + src, v: nilaiSelSiswa(t.st, p[1]) };
    });
  });
}

function unduhDraft() {
  if (!xlsxSiap()) { toast('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.', 'err'); return; }
  const paket = paketAktifApp();
  const c = PAKET[paket];
  const mapel = daftarMapel(paket);
  const tahun = tahunSekarang();
  const rec = activeRec() || {};
  const wb = XLSX.utils.book_new();

  const petunjuk = [
    ['DRAFT RAPOR DIGITAL — ' + (PAKET_LABEL[paket] || paket)],
    [],
    ['Cara pakai:'],
    ['1. Tab "Data Siswa" — pusat data. Semua isian siswa ada di sini: NISN, NIPD, nama, No Rapor, kelas, tingkatan, L/P, tempat & tanggal lahir, agama, anak ke, alamat, telepon, ayah, ibu, wali beserta pekerjaannya, dan baris "diterima di sekolah ini". Kolom Nama wajib terisi.'],
    ['   Isi di sini saja. Saat berkas diunggah kembali, seluruh kolom masuk ke aplikasi. Kolom yang dikosongkan ikut dikosongkan.'],
    ['2. Tab "Nilai 6 Semester" — satu baris per siswa, kolom 1-6 = semester 1 sampai 6. Tahun pelajaran naik otomatis tiap dua semester, kelas ikut naik. Cukup isi angka 0-100 pada semester yang ada; semester kosong tidak dibuat.'],
    ['3. Tab "Daftar Nilai" — satu baris per siswa, sama seperti tab Nilai 6 Semester: tiap mata pelajaran punya kolom semester 1 sampai 6 dan warnanya berbeda-beda. Cukup isi Kelas Awal dan Tahun Awal; kelas dan tahun naik otomatis tiap 2 semester.'],
    ['   NISN, NIPD, nama, dan kelas di tab 2, 3, dan 4 terisi sendiri dari tab "Data Siswa". Tulis data siswa HANYA di tab "Data Siswa"; tab lain ikut berubah. Baris kosong tambahan (5 siswa) sudah tersambung, jadi siswa baru di tab "Data Siswa" langsung muncul di tab nilai. Jangan menimpa kolom itu dengan ketikan biasa; siswa ke-6 dan seterusnya: salin baris yang sudah ada (termasuk rumusnya) ke bawah.'],
    ['4. Tab "Capaian" — satu baris per semester: kolom 1 semester, kolom 2 tahun pelajaran, lalu satu kolom per mata pelajaran. Satu kalimat itu dipakai semua siswa pada semester dan tahun itu.'],
    ['5. Tab "KKM" — ubah KKM mata pelajaran bila perlu.'],
    ['6. Simpan berkas, lalu di aplikasi klik "Unggah kembali Excel". Semua data langsung masuk otomatis.'],
    [],
    ['CONTOH NILAI 6 SEMESTER (Paket C, mulai kelas X tahun 2023/2024):'],
    ['Semester 1 = 2023/2024 Ganjil (kelas X), 2 = 2023/2024 Genap (kelas X),'],
    ['Semester 3 = 2024/2025 Ganjil (kelas XI), 4 = 2024/2025 Genap (kelas XI),'],
    ['Semester 5 = 2025/2026 Ganjil (kelas XII), 6 = 2025/2026 Genap (kelas XII).'],
    ['Bila guru hanya mengisi 3 semester, siswa itu hanya punya 3 semester. Bila penuh, 6 semester.'],
    ['Tahun awal bisa diubah manual di kolom "Tahun Awal" pada baris siswa.'],
    [],
    ['CONTOH ISIAN (tab Daftar Nilai):'],
    ['NISN', 'Nama', 'Kelas Awal', 'Tahun Awal', 'Matematika — 1', 'Matematika — 2', 'Matematika — 3'],
    ['0031234567', 'FAISAL FARID', 'X', '2023/2024', '82', '85', '88'],
    [],
    ['CARA MENGISI HEADER RAPOR (otomatis):'],
    ['- Nama sekolah, alamat, NPSN: dari aplikasi (menu Sekolah & Tanda Tangan).'],
    ['- Tanda tangan kepala sekolah, guru, dan stempel: diunggah langsung di menu Sekolah & Tanda Tangan (bukan di Excel ini).'],
    ['- Kelas: kolom Kelas di tiap baris.'],
    ['- Semester: kolom 1 = Ganjil, 2 = Genap, 3 = Ganjil tahun berikutnya, dan seterusnya sampai 6.'],
    ['- Tingkatan: otomatis dari Kelas (kelas 10–11 = Tingkatan 5 / Mahir 1, kelas 12 = Tingkatan 6 / Mahir 2). Bisa diubah di kolom Tingkatan.'],
    ['- Naik kelas / ganti tahun? Ubah Kelas Awal dan Tahun Awal pada baris siswa itu. Semester berikutnya ikut naik otomatis.'],
    ['- Tahun Awal: tahun pelajaran semester 1 siswa itu.'],
    ['Satu siswa cukup satu baris, untuk semua semester (1 sampai 6). Jangan buat baris kedua untuk siswa yang sama.'],
    [],
    ['Penting: jangan mengubah atau menghapus baris judul (header) di setiap tab.'],
    ['Baris kosong di bagian bawah "Data Siswa" dan "Daftar Nilai" boleh diisi siswa baru; sistem membuat datanya otomatis.'],
  ];
  tambahSheet(wb, SHEET.petunjuk, petunjuk, [{ wch: 115 }]);

  // ---- Data Siswa ----
  /* Urutan kolom kunci SAMA di semua tab: No, NISN, NIPD, Nama. */
  /* Semua isian data siswa dimuat di sini: Excel = pusat data. */
  const sHead = ['No', 'NISN', 'NIPD', 'Nama', 'No Rapor', 'Kelas', 'Tingkatan', 'L/P',
    'Tempat Lahir', 'Tanggal Lahir', 'Agama', 'Anak Ke', 'Alamat', 'Telepon',
    'Nama Ayah', 'Pekerjaan Ayah', 'Nama Ibu', 'Pekerjaan Ibu',
    'Nama Wali', 'Pekerjaan Wali', 'Diterima di Kelas', 'Tanggal Diterima', 'Diterima Sebagai'];
  const sRows = [['DATA SISWA'], ['Tahun Pelajaran', tahun], [], sHead];
  DB.students.forEach((s, i) => {
    sRows.push([i + 1, s.nisn || '', s.nipd || '', s.nama || '', s.noRapor || '',
      kelasSiswa(s), tingkatanSiswa(s),
      /^p/i.test(s.jenisKelamin || '') ? 'P' : 'L', s.tempatLahir || '', s.tanggalLahir || '',
      s.agama || '', s.anakKe || '', s.alamat || '', s.telepon || '',
      s.ayah || '', s.pekerjaanAyah || '', s.ibu || '', s.pekerjaanIbu || '',
      s.wali || '', s.pekerjaanWali || '',
      s.diterimaKelas || '', s.diterimaTanggal || '', s.diterimaSebagai || '']);
  });
  for (let i = 0; i < 5; i++) {
    const kosong = new Array(sHead.length).fill('');
    kosong[0] = DB.students.length + i + 1;
    kosong[6] = (PAKET[paket] || {}).tingkatan || '';
    sRows.push(kosong);
  }
  tambahSheet(wb, SHEET.siswa, sRows, [
    { wch: 5 }, { wch: 15 }, { wch: 13 }, { wch: 50 }, { wch: 10 }, { wch: 8 }, { wch: 10 },
    { wch: 5 }, { wch: 16 }, { wch: 13 }, { wch: 10 }, { wch: 8 }, { wch: 42 }, { wch: 14 },
    { wch: 24 }, { wch: 18 }, { wch: 24 }, { wch: 18 }, { wch: 22 }, { wch: 18 },
    { wch: 14 }, { wch: 14 }, { wch: 14 },
  ], 'A4:' + XLSX.utils.encode_col(sHead.length - 1) + sRows.length);

  // ---- Daftar Nilai: satu baris per siswa, tiap mapel punya kolom semester 1-6 ----
  const jmlSemNil = jumlahSemesterDraf();
  const thNil = tahun;
  const nRows = [['DAFTAR NILAI — ' + (PAKET_LABEL[paket] || paket)],
    ['Tahun awal draf', thNil, '', '', '', 'Jumlah semester', jmlSemNil],
    ['Satu siswa satu baris. Tiap mata pelajaran punya kolom semester 1 sampai ' + jmlSemNil + ', dan warnanya berbeda untuk tiap mata pelajaran. Isi angka 0-100 pada semester yang ada. Tahun pelajaran dan kelas naik otomatis tiap 2 semester.']];
  const lebarNil = 6 + mapel.length * jmlSemNil;
  const barisKosongNil = () => new Array(lebarNil).fill('');
  nRows[3] = barisKosongNil();
  nRows[4] = barisKosongNil();
  nRows[5] = barisKosongNil();
  const hNil = ['No', 'NISN', 'NIPD', 'Nama', 'Kelas Awal', 'Tahun Awal'];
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
  DB.students.forEach(st => {
    const plan = rencanaSemester(st, '', jmlSemNil);
    const row = [noNil++, st.nisn || '', st.nipd || '', st.nama || '', kelasSiswa(st), plan[0] ? plan[0].tahun : thNil];
    mapel.forEach(m => {
      plan.forEach(p => {
        const r = recDari(st, p.tahun, p.semester);
        row.push(r && r.nilai[m.key] != null ? r.nilai[m.key] : '');
      });
    });
    nRows.push(row);
  });
  for (let i = 0; i < 5; i++) {
    const kosong = [noNil++, '', '', '', '', thNil];
    for (let j = 0; j < mapel.length * jmlSemNil; j++) kosong.push('');
    nRows.push(kosong);
  }
  const nCols = [{ wch: 5 }, { wch: 15 }, { wch: 13 }, { wch: 50 }, { wch: 8 }, { wch: 13 }];
  for (let j = 0; j < mapel.length * jmlSemNil; j++) nCols.push({ wch: 6 });
  const wsNilai = tambahSheet(wb, SHEET.nilai, nRows, nCols,
    'A7:' + XLSX.utils.encode_col(hNil.length - 1) + nRows.length, mergesNil);
  /* NISN, NIPD, nama, dan kelas awal mengikuti tab Data Siswa. */
  const tautanNilai = DB.students.map((st, i) => ({ r: 8 + i, i, st, kolom: TAUTAN_NILAI6 }));
  for (let i = 0; i < 5; i++) tautanNilai.push({ r: 8 + DB.students.length + i, i: DB.students.length + i, kolom: TAUTAN_NILAI6 });
  tautkanSiswa(wsNilai, tautanNilai);

  // ---- Nilai semua semester: satu baris per siswa, kolom 1..6 (atau 1..12) ----
  const jmlSem = jumlahSemesterDraf();
  const thDraf = tahun;
  const n6Rows = [];
  n6Rows[0] = ['NILAI SEMUA SEMESTER — ' + (PAKET_LABEL[paket] || paket)];
  n6Rows[1] = ['Tahun awal draf', thDraf, '', '', '', 'Jumlah semester', jmlSem];
  n6Rows[2] = ['Isi angka 0-100. Kolom 1-6 = semester 1 sampai 6. Tahun pelajaran naik otomatis tiap 2 semester, kelas ikut naik. Kosongkan semester yang belum ada.'];
  const lebar6 = 6 + mapel.length * jmlSem;
  const barisKosong6 = () => new Array(lebar6).fill('');
  n6Rows[3] = barisKosong6();
  n6Rows[4] = barisKosong6();
  n6Rows[5] = barisKosong6();
  n6Rows[6] = ['No', 'NISN', 'NIPD', 'Nama', 'Kelas', 'Tahun Awal'];
  const merges = [];
  mapel.forEach((m, bi) => {
    const mulai = 6 + bi * jmlSem;
    n6Rows[3][mulai] = m.nama;
    for (let s = 0; s < jmlSem; s++) {
      n6Rows[4][mulai + s] = tahunTambah(thDraf, Math.floor(s / 2));
      n6Rows[5][mulai + s] = s + 1;
      n6Rows[6][mulai + s] = m.nama + ' — ' + (s + 1);
    }
    if (jmlSem > 1) merges.push({ s: { r: 3, c: mulai }, e: { r: 3, c: mulai + jmlSem - 1 } });
  });
  let no6 = 1;
  DB.students.forEach(st => {
    const plan = rencanaSemester(st, '', jmlSem);
    const row = [no6++, st.nisn || '', st.nipd || '', st.nama || '', kelasSiswa(st), plan[0] ? plan[0].tahun : thDraf];
    /* Urutan kolom harus sama dengan judul: mapel dulu, lalu semester. */
    mapel.forEach(m => {
      plan.forEach(p => {
        const r = recDari(st, p.tahun, p.semester);
        row.push(r && r.nilai[m.key] != null ? r.nilai[m.key] : '');
      });
    });
    n6Rows.push(row);
  });
  for (let i = 0; i < 5; i++) {
    const kosong = [no6++, '', '', '', '', thDraf];
    for (let j = 0; j < mapel.length * jmlSem; j++) kosong.push('');
    n6Rows.push(kosong);
  }
  const n6Cols = [{ wch: 5 }, { wch: 15 }, { wch: 13 }, { wch: 46 }, { wch: 8 }, { wch: 13 }];
  for (let j = 0; j < mapel.length * jmlSem; j++) n6Cols.push({ wch: 6 });
  const wsNilai6 = tambahSheet(wb, SHEET.nilai6, n6Rows, n6Cols,
    'A7:' + XLSX.utils.encode_col(n6Rows[6].length - 1) + n6Rows.length, merges);
  const tautanN6 = DB.students.map((st, i) => ({ r: 8 + i, i, st, kolom: TAUTAN_NILAI6 }));
  for (let i = 0; i < 5; i++) tautanN6.push({ r: 8 + DB.students.length + i, i: DB.students.length + i, kolom: TAUTAN_NILAI6 });
  tautkanSiswa(wsNilai6, tautanN6);

  // ---- Capaian: satu baris per semester, satu kalimat dipakai semua siswa ----
  const capPlan = [];
  const kelasDasar = (DB.students[0] && kelasSiswa(DB.students[0])) || ((PAKET[paket] || {}).kelasList || ['X'])[0];
  for (let k = 1; k <= jmlSem; k++) {
    const langkah = Math.floor((k - 1) / 2);
    const th = tahunTambah(thDraf, langkah);
    const sem = (k % 2 === 1) ? 'Ganjil' : 'Genap';
    let kelas = '';
    DB.students.forEach(st => {
      if (kelas) return;
      const r = recDari(st, th, sem);
      if (r && r.kelas) kelas = String(r.kelas).trim();
    });
    capPlan.push({ tahun: th, semester: sem, kelas: kelas || kelasKe(paket, kelasDasar, langkah) });
  }
  const cRows = [];
  cRows[0] = ['CAPAIAN KOMPETENSI — ' + (PAKET_LABEL[paket] || paket)];
  cRows[1] = ['Isi satu kalimat capaian per mata pelajaran. Kalimat yang sama dipakai semua siswa pada semester dan tahun pelajaran di baris itu. Kolom 1 = semester, kolom 2 = tahun pelajaran. Jangan ubah baris judul.'];
  cRows[2] = ['Semester', 'Tahun Pelajaran'].concat(mapel.map(m => m.nama));
  capPlan.forEach(p => {
    const row = [p.semester, p.tahun];
    mapel.forEach(m => row.push(capaianUmum(paket, m.key, p.kelas, p.semester) || ''));
    cRows.push(row);
  });
  const cCols = [{ wch: 12 }, { wch: 15 }];
  mapel.forEach(() => cCols.push({ wch: 48 }));
  tambahSheet(wb, SHEET.capaian, cRows, cCols,
    'A3:' + XLSX.utils.encode_col(cRows[2].length - 1) + cRows.length);

  // ---- KKM ----
  const kRows = [['KKM PER MATA PELAJARAN'], ['Mata Pelajaran', 'KKM']];
  mapel.forEach(m => {
    const v = (rec.kkm && rec.kkm[m.key] != null && rec.kkm[m.key] !== '') ? rec.kkm[m.key] : c.kkm;
    kRows.push([m.nama, v]);
  });
  tambahSheet(wb, SHEET.kkm, kRows, [{ wch: 42 }, { wch: 8 }]);

  const namaBerkas = 'draft-rapor-' + paket + '-' + String(tahun).replace('/', '-') + '.xlsx';
  try {
    const bytesX = warnaiTabNilai(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }), mapel, jmlSemNil, SHEET.nilai);
    const blobX = new Blob([bytesX], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blobX);
    a.download = namaBerkas;
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (e) {
    XLSX.writeFile(wb, namaBerkas);
  }
  toast('Draft Excel diunduh: Data Siswa, Daftar Nilai (1 siswa 1 baris), Nilai ' + jmlSem + ' Semester, Capaian, dan KKM.', 'ok');
}

/* ---------------- baca berkas Excel ---------------- */
function sheetDari(wb, nama) {
  const target = norm(nama);
  const found = (wb.SheetNames || []).find(n => norm(n) === target);
  return found ? wb.Sheets[found] : null;
}

/* Sel yang hanya berisi rumus rujukan ke tab Data Siswa (mis. ='Data Siswa'!B5). */
function rujukanDataSiswa(f) {
  const m = String(f || '').match(/^'?Data Siswa'?!\$?([A-Z]{1,3})\$?(\d+)$/i);
  return m ? { kolom: m[1].toUpperCase(), baris: Number(m[2]) } : null;
}

function barisSheet(ws, refWs) {
  if (!ws || !ws['!ref']) return [];
  const rows = XLSX.utils.sheet_to_json(ws, {
    header: 1, raw: false, defval: '', blankrows: true, dateNF: 'yyyy-mm-dd',
  }).map(r => (r || []).map(c => String(c == null ? '' : c).trim()));
  if (!refWs) return rows;
  /* Sel kosong yang berisi rumus rujukan diisi dari tab Data Siswa. */
  const range = XLSX.utils.decode_range(ws['!ref']);
  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const cell = ws[XLSX.utils.encode_cell({ r: R, c: C })];
      if (!cell || !cell.f) continue;
      if (rows[R] && rows[R][C]) continue;
      const rf = rujukanDataSiswa(cell.f);
      if (!rf) continue;
      const src = refWs[rf.kolom + rf.baris];
      const v = src ? (src.v != null ? src.v : '') : '';
      if (!rows[R]) rows[R] = [];
      rows[R][C] = String(v == null ? '' : v).trim();
    }
  }
  return rows;
}

/* Cadangan: baris nilai yang NISN/NIPD/nama-nya kosong diisi dari tab Data Siswa
   menurut nomor di kolom "No" (No nilai = No di tab Data Siswa). */
function lengkapiDariDataSiswa(rows, wsSiswa) {
  if (!wsSiswa || !rows || !rows.length) return rows;
  const hIdx = rows.findIndex(r => r && norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdx < 0) return rows;
  const head = rows[hIdx].map(norm);
  const cNisn = head.indexOf('nisn');
  const cNipd = kolomCari(head, ['nipd', 'nis']);
  const cNama = head.indexOf('nama');
  if (cNama < 0) return rows;
  const cKelas = head.indexOf('kelas');
  const cTk = head.indexOf('tingkatan');
  const sRows = barisSheet(wsSiswa);
  const sIdx = sRows.findIndex(r => r && norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (sIdx < 0) return rows;
  const sHead = sRows[sIdx].map(norm);
  const sNisn = sHead.indexOf('nisn');
  const sNipd = kolomCari(sHead, ['nipd', 'nis']);
  const sNama = sHead.indexOf('nama');
  const sKelas = sHead.indexOf('kelas');
  const sTk = sHead.indexOf('tingkatan');
  for (let r = hIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || barisKosong(row)) continue;
    const isi = c => (c >= 0 && row[c] != null) ? String(row[c]).trim() : '';
    if (isi(cNisn) || isi(cNipd) || isi(cNama)) continue;
    const no = parseInt(String(row[0] || '').replace(/\D/g, ''), 10);
    if (!no) continue;
    const src = sRows[sIdx + no];
    if (!src) continue;
    const sv = c => (c >= 0 && src[c] != null) ? String(src[c]).trim() : '';
    if (!sv(sNama)) continue;
    if (cNisn >= 0 && sNisn >= 0) row[cNisn] = sv(sNisn);
    if (cNipd >= 0 && sNipd >= 0) row[cNipd] = sv(sNipd);
    row[cNama] = sv(sNama);
    if (cKelas >= 0 && sKelas >= 0 && !isi(cKelas)) row[cKelas] = sv(sKelas);
    if (cTk >= 0 && sTk >= 0 && !isi(cTk)) row[cTk] = sv(sTk);
  }
  return rows;
}

function kolomCari(head, pilihan) {
  for (let i = 0; i < pilihan.length; i++) {
    const idx = head.indexOf(pilihan[i]);
    if (idx >= 0) return idx;
  }
  return -1;
}

function tahunDariSiswa(st) {
  const out = [];
  recList(st).forEach(k => {
    const th = k.split('|')[0];
    if (th && out.indexOf(th) < 0) out.push(th);
  });
  if (!out.length) out.push(tahunSekarang());
  return out.sort();
}

function kelasDiTahun(st, th) {
  const g = recDari(st, th, 'Ganjil');
  const n = recDari(st, th, 'Genap');
  return (g && g.kelas) || (n && n.kelas) || kelasSiswa(st);
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/* Kelas romawi (IV, X, ...) atau angka → tingkatan setara PKBM (1..6) */
function tingkatanDariKelas(kelas) {
  return tingkatanSetara(kelas);
}

/* Rapikan tulisan tingkatan: "IV" jadi 4, "tingkat 4" jadi "4" */
function tieTingkatan(v) {
  const teks = String(v || '').trim();
  if (!teks) return '';
  const roman = ROMAN.indexOf(teks.toUpperCase());
  if (roman > 0) return String(roman);
  return teks.replace(/^tingkat\s*/i, '').trim();
}

function tingkatanSiswa(s) {
  const keys = recList(s);
  for (let i = keys.length - 1; i >= 0; i--) {
    const r = s.records[keys[i]] || {};
    const t = r.tingkatan || tingkatanDariKelas(r.kelas);
    if (t) return t;
  }
  return tingkatanDariKelas(kelasSiswa(s)) || (PAKET[paketOf(s)] || {}).tingkatan || '';
}

function tingkatanDiTahun(st, th) {
  const g = recDari(st, th, 'Ganjil');
  const n = recDari(st, th, 'Genap');
  return (g && g.tingkatan) || (n && n.tingkatan) ||
    tingkatanDariKelas(kelasDiTahun(st, th)) || '';
}


/* fileSedangDiimpor: daftar id siswa yang berasal dari Excel yang sedang
   diimpor. Siswa lama yang tidak ada di Excel baru dihapus di akhir impor,
   supaya Excel kedua benar-benar menggantikan Excel pertama. */
var fileSedangDiimpor = null;

function tandaiSiswaDariBerkas(st) {
  if (fileSedangDiimpor && st && st.id) fileSedangDiimpor.add(st.id);
}

/* Hapus siswa lama yang tidak ada di Excel yang baru saja diunggah.
   Mengembalikan jumlah siswa yang terhapus. */
function sisihkanSiswaLama(setBaru) {
  const pakai = setBaru || fileSedangDiimpor;
  if (!pakai) return 0;
  var sebelum = DB.students.length;
  DB.students = DB.students.filter(st => pakai.has(st.id));
  return sebelum - DB.students.length;
}

/* Dari tombol mana berkas diunggah ('#fileSiswaXlsx' atau '#fileDraft'),
   supaya pesan hasil tampil di tempat yang sedang dilihat pengguna. */
var sumberUnggahTerakhir = '';

function imporSiswaSheet(rows, hasil) {
  const hIdx = rows.findIndex(r => r.some(c => norm(c) === 'nama'));
  if (hIdx < 0) return;
  const head = rows[hIdx].map(norm);
  const cNama = kolomCari(head, ['nama', 'namasiswa', 'namapesertadidik']);
  const cNipd = kolomCari(head, ['nipd', 'nis', 'nomorinduk', 'nomorindukpesertadidik']);
  const cNisn = kolomCari(head, ['nisn']);
  const cKelas = kolomCari(head, ['kelas', 'rombel']);
  const cJk = kolomCari(head, ['lp', 'jk', 'jeniskelamin']);
  const cTempat = kolomCari(head, ['tempatlahir']);
  const cTgl = kolomCari(head, ['tanggallahir']);
  const cAgama = kolomCari(head, ['agama']);
  const cAlamat = kolomCari(head, ['alamat', 'alamatpesertadidik']);
  const cAyah = kolomCari(head, ['namaayah', 'ayah']);
  const cIbu = kolomCari(head, ['namaibu', 'ibu']);
  const cNoRapor = kolomCari(head, ['norapor', 'nomorapor']);
  const cTingkatan = kolomCari(head, ['tingkatan']);
  const cAnakKe = kolomCari(head, ['anakke']);
  const cTelepon = kolomCari(head, ['telepon', 'telp', 'hp', 'nomorhp']);
  const cKerjaAyah = kolomCari(head, ['pekerjaanayah', 'kerjaayah', 'pekerjaanorangtuaayah']);
  const cKerjaIbu = kolomCari(head, ['pekerjaanibu', 'kerjaibu', 'pekerjaanorangtuaibu']);
  const cWali = kolomCari(head, ['namawali', 'wali', 'namaorangtua']);
  const cKerjaWali = kolomCari(head, ['pekerjaanwali', 'kerjawali']);
  const cTerimaKelas = kolomCari(head, ['diterimadikelas', 'diterimakelas']);
  const cTerimaTgl = kolomCari(head, ['diterimatanggal', 'tanggalditerima', 'diterimatgl']);
  const cTerimaSebagai = kolomCari(head, ['diterimasebagai']);
  const ambil = (row, i) => (i >= 0 ? String(row[i] || '').trim() : '');

  for (let i = hIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || barisKosong(row)) continue;
    if (norm(row[0]) === 'tahunpelajaran') continue;
    const nama = ambil(row, cNama);
    const nisn = ambil(row, cNisn).replace(/\D/g, '');
    const nipd = ambil(row, cNipd);
    if (!nama && !nisn && !nipd) continue;

    let st = cariSiswaDraft(nisn, nama, nipd);
    if (!st) {
      if (!nama) continue;
      st = buatSiswaBaru();
      tandaiSiswaDariBerkas(st);
      st.nama = nama;
      hasil.siswaBaru++;
    } else hasil.siswaUbah++;
    tandaiSiswaDariBerkas(st);

    if (nama) st.nama = nama;
    if (nisn) st.nisn = nisn;
    if (nipd) st.nipd = nipd;
    const kelas = ambil(row, cKelas);
    if (kelas) { st.kelas = kelas; if (!st.diterimaKelas) st.diterimaKelas = kelas; }
    const jk = ambil(row, cJk);
    if (jk) st.jenisKelamin = /^l/i.test(jk) ? 'Laki-laki' : 'Perempuan';
    const tempat = ambil(row, cTempat); if (tempat) st.tempatLahir = tempat;
    const tgl = ambil(row, cTgl); if (tgl) st.tanggalLahir = parseTanggalLahir(tgl) || tgl;
    const agama = ambil(row, cAgama);
    if (agama) st.agama = AGAMA.find(a => norm(a) === norm(agama)) || agama;
    const alamat = ambil(row, cAlamat); if (alamat) st.alamat = alamat;
    const ayah = ambil(row, cAyah); if (ayah) st.ayah = ayah;
    const ibu = ambil(row, cIbu); if (ibu) st.ibu = ibu;
    const noRapor = ambil(row, cNoRapor); if (noRapor) st.noRapor = noRapor;
    /* Kolom tambahan: Excel = pusat data. Bila kolomnya ada tetapi selnya kosong,
       isian di aplikasi ikut dikosongkan. Berkas lama tanpa kolom ini tidak menyentuhnya. */
    const salin = (kol, kunci, ubah) => {
      if (kol < 0) return;
      const v = ambil(row, kol);
      st[kunci] = ubah ? (ubah(v) || v) : v;
    };
    salin(cAnakKe, 'anakKe');
    salin(cTelepon, 'telepon');
    salin(cKerjaAyah, 'pekerjaanAyah');
    salin(cKerjaIbu, 'pekerjaanIbu');
    salin(cWali, 'wali');
    salin(cKerjaWali, 'pekerjaanWali');
    salin(cTerimaKelas, 'diterimaKelas');
    salin(cTerimaTgl, 'diterimaTanggal', parseTanggalLahir);
    salin(cTerimaSebagai, 'diterimaSebagai');
    const tingkatan = ambil(row, cTingkatan);
    if (tingkatan) {
      // Data Siswa = data induk: tingkatan dipakai untuk tahun terlama
      const keys = recList(st);
      const r = keys.length ? ensureRecord(st, keys[0]) : ensureRecord(st);
      r.tingkatan = tingkatan;
      r.tingkatanManual = tingkatan !== tingkatanDariKelas(r.kelas);
    }
  }
}

function imporNilaiSheet(rows, hasil) {
  /* Format sekarang: satu baris per siswa dengan kolom semester 1-6 pada
     tiap mata pelajaran — dibaca sama seperti tab "Nilai 6 Semester". */
  const hIdxAwal = rows.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdxAwal >= 0 && (rows[hIdxAwal] || []).some(c => /[\u2014\u2013-]\s*\d{1,2}\s*$/.test(String(c || '')))) {
    imporNilai6Sheet(rows, hasil);
    return;
  }
  const hIdx = rows.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdx < 0) return;
  let tahun = '';
  for (let i = 0; i < hIdx; i++) {
    if (norm(rows[i][0]) === 'tahunpelajaran' && rows[i][1]) tahun = String(rows[i][1]).trim();
  }
  const tahunDipakai = tahun || tahunSekarang();
  const headAsli = rows[hIdx];
  const head = headAsli.map(norm);
  const sub = rows[hIdx + 1] || [];
  const cNama = kolomCari(head, ['nama']);
  const cNisn = kolomCari(head, ['nisn']);
  const cNipd = kolomCari(head, ['nipd', 'nis']);
  const cKelas = kolomCari(head, ['kelas']);
  const cTahun = kolomCari(head, ['tahunpelajaran', 'tahun']);
  const cTingkatan = kolomCari(head, ['tingkatan', 'tingkat']);
  const mulai = Math.max(cNama, cKelas, cTahun, cTingkatan, 4) + 1;
  const mapel = daftarMapel(paketAktifApp());

  let carry = null;
  const kolom = [];
  for (let i = mulai; i < headAsli.length; i++) {
    const label = String(headAsli[i] || '').trim();
    if (!label) {
      /* format lama: nama mapel di satu sel, semester di baris bawah */
      if (!carry) continue;
      const sem = /genap/i.test(norm(sub[i] || '')) ? 'Genap' : 'Ganjil';
      kolom.push({ i, key: carry, sem });
      continue;
    }
    /* format baru: "Matematika — Ganjil" / "Matematika — Genap" */
    const semJudul = /\bgenap\b/i.test(label) ? 'Genap' : (/\bganjil\b/i.test(label) ? 'Ganjil' : '');
    const bersih = label.replace(/\s*[\u2014\u2013\-(\[]?\s*(ganjil|genap)\s*\)?\]?\s*$/i, '').trim();
    const key = matchMapel(bersih || label, mapel);
    if (!key) continue;
    carry = key;
    kolom.push({ i, key, sem: semJudul || 'Ganjil' });
  }
  if (!kolom.length) return;

  for (let i = hIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || barisKosong(row)) continue;
    const nama = cNama >= 0 ? String(row[cNama] || '').trim() : '';
    const nisn = cNisn >= 0 ? String(row[cNisn] || '').replace(/\D/g, '') : '';
    const nipd = cNipd >= 0 ? String(row[cNipd] || '').trim() : '';
    if (!nama && !nisn && !nipd) continue;

    let st = cariSiswaDraft(nisn, nama, nipd);
    if (!st) {
      if (!nama) continue;
      st = buatSiswaBaru();
      tandaiSiswaDariBerkas(st);
      st.nama = nama;
      st.nisn = nisn;
      st.nipd = nipd || nisn;
      hasil.siswaBaru++;
    }
    tandaiSiswaDariBerkas(st);
    const kelas = cKelas >= 0 ? String(row[cKelas] || '').trim() : '';
    if (kelas) { st.kelas = kelas; if (!st.diterimaKelas) st.diterimaKelas = kelas; }
    const tahunBaris = (cTahun >= 0 && String(row[cTahun] || '').trim()) || tahunDipakai;
    const tingkatan = cTingkatan >= 0 ? String(row[cTingkatan] || '').trim() : '';

    // kelas & tingkatan berlaku untuk tahun itu saja (semester yang sudah ada)
    if (kelas || tingkatan) {
      ['Ganjil', 'Genap'].forEach(sm => {
        const r = st.records[tahunBaris + '|' + sm];
        if (!r) return;
        if (kelas) r.kelas = kelas;
        if (tingkatan) {
          r.tingkatan = tingkatan;
          r.tingkatanManual = tingkatan !== tingkatanDariKelas(r.kelas);
        }
      });
    }

    let terisi = 0;
    kolom.forEach(k => {
      const teks = String(row[k.i] == null ? '' : row[k.i]).trim();
      if (!teks) return;
      const v = numOf(teks);
      if (v === null) { hasil.dilewati++; return; }
      const rec = ensureRecord(st, tahunBaris + '|' + k.sem);
      rec.tahun = tahunBaris;
      rec.semester = k.sem;
      if (kelas) rec.kelas = kelas;
      if (tingkatan) { rec.tingkatan = tingkatan; rec.tingkatanManual = tingkatan !== tingkatanDariKelas(rec.kelas); }
      rec.nilai[k.key] = v;
      hasil.nilai++;
      terisi++;
    });
    if (terisi) ensureRecord(st);
  }
}

/* Baca tab "Nilai 6 Semester": kelompok mapel di atas, nomor semester di barisnya. */
function kolomNilai6(rows, hIdx, mapel, jmlDefault) {
  const barisJudul = rows[hIdx] || [];
  const angkaSem = c => /^\d{1,2}(\s|\(|$)/.test(String(c == null ? '' : c).trim());
  let grupRow = -1, nomorRow = -1;
  for (let r = hIdx - 1; r >= 0 && r >= hIdx - 4; r--) {
    const sel = rows[r] || [];
    if (grupRow < 0 && sel.some(c => matchMapel(c, mapel))) grupRow = r;
    if (nomorRow < 0 && sel.filter(angkaSem).length >= 3) nomorRow = r;
  }
  /* Format PKBM: nama mapel ada di baris judul yang sama (No, NISN, Nama, mapel...). */
  if (grupRow < 0 && barisJudul.some(c => matchMapel(c, mapel))) grupRow = hIdx;
  const barisGrup = grupRow >= 0 ? (rows[grupRow] || []) : [];
  /* Kolom mapel pertama (bukan selalu kolom ke-7). */
  let mulai = 0;
  for (let i = 0; i < barisGrup.length; i++) {
    if (matchMapel(barisGrup[i], mapel)) { mulai = i; break; }
  }
  const kolom = [];
  let carry = null;
  const lebar = Math.max(barisJudul.length, barisGrup.length);
  for (let i = mulai; i < lebar; i++) {
    const g = grupRow >= 0 ? String(barisGrup[i] == null ? '' : barisGrup[i]).trim() : '';
    if (g) { const k = matchMapel(g, mapel); if (k) carry = k; }
    if (!carry) continue;
    let n = 0;
    if (nomorRow >= 0) {
      const m = String((rows[nomorRow] || [])[i] == null ? '' : (rows[nomorRow] || [])[i]).trim().match(/^(\d{1,2})/);
      if (m) n = parseInt(m[1], 10);
    }
    if (!(n >= 1)) n = ((i - mulai) % jmlDefault) + 1;
    kolom.push({ i, key: carry, k: n });
  }
  return kolom;
}

/* Baris judul/subjudul di dalam tab tidak boleh dianggap siswa. */
function barisBukanSiswa(row, cNama) {
  const n0 = norm(row[0]);
  if (n0 === 'no' || n0 === 'nomor' || n0 === 'nis' || n0 === 'nisn') return true;
  const nm = cNama >= 0 ? norm(row[cNama]) : '';
  if (nm === 'nama' || nm === 'namasiswa') return true;
  if (/^tahun(pelajaran|awal)/.test(nm)) return true;
  if (/^kelasawal/.test(nm)) return true;
  return false;
}

function imporNilai6Sheet(rows, hasil) {
  const mapel = daftarMapel(paketAktifApp());
  const hIdx = rows.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdx < 0) return;
  const head = rows[hIdx].map(norm);
  const cNisn = head.indexOf('nisn');
  const cNipd = kolomCari(head, ['nipd', 'nis']);
  const cNama = head.indexOf('nama');
  const cKelas = kolomCari(head, ['kelas', 'kelasawal']);
  const cTahun = kolomCari(head, ['tahunawal', 'tahunpelajaranawal', 'tahunpelajaran', 'tahun']);
  /* Jumlah semester dibaca dari berkas (sel "Jumlah semester"), bukan dari pilihan di layar. */
  let jmlDraf = jumlahSemesterDraf();
  for (let r = 0; r < hIdx; r++) {
    const sel = rows[r] || [];
    for (let i = 0; i < sel.length - 1; i++) {
      if (/^jumlahsemester/.test(norm(sel[i]))) {
        const n = parseInt(String(sel[i + 1] || '').replace(/\D/g, ''), 10);
        if (n === 6 || n === 12) jmlDraf = n;
      }
    }
  }
  const kolom = kolomNilai6(rows, hIdx, mapel, jmlDraf);
  if (!kolom.length) return;

  let tahunDraf = '';
  let kelasAwal = '';
  for (let r = 0; r < hIdx; r++) {
    const sel = rows[r] || [];
    for (let i = 0; i < sel.length - 1; i++) {
      const label = norm(sel[i]);
      if (/^tahunawal/.test(label) || /^tahunpelajaran/.test(label)) {
        const m = String(sel[i + 1] || '').match(/(\d{4})\s*\/\s*(\d{4})/);
        /* "Tahun awal" lebih diutamakan daripada "Tahun Pelajaran". */
        if (m && (!tahunDraf || /^tahunawal/.test(label))) tahunDraf = m[1] + '/' + m[2];
      }
      if (/^kelasawal/.test(label)) {
        const k = String(sel[i + 1] || '').trim();
        const nk = parseInt(k, 10);
        kelasAwal = (nk >= 1 && nk < ROMAN.length) ? ROMAN[nk] : k;
      }
    }
  }
  if (!tahunDraf) tahunDraf = tahunSekarang();
  const maksSem = kolom.reduce((a, k) => Math.max(a, k.k), 6);

  for (let i = hIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || barisKosong(row)) continue;
    if (barisBukanSiswa(row, cNama)) continue;
    const nama = cNama >= 0 ? String(row[cNama] || '').trim() : '';
    const nisn = cNisn >= 0 ? String(row[cNisn] || '').replace(/\D/g, '') : '';
    const nipd = cNipd >= 0 ? String(row[cNipd] || '').trim() : '';
    if (!nama && !nisn && !nipd) continue;
    if (!kolom.some(k => numOf(row[k.i]) !== null)) continue;

    let st = cariSiswaDraft(nisn, nama, nipd);
    if (!st) {
      if (!nama) continue;
      st = buatSiswaBaru();
      tandaiSiswaDariBerkas(st);
      st.nama = nama;
      st.nisn = nisn;
      st.nipd = nipd || nisn;
      hasil.siswaBaru++;
    } else hasil.siswaUbah++;
    tandaiSiswaDariBerkas(st);

    const kelas = (cKelas >= 0 ? String(row[cKelas] || '').trim() : '') || kelasAwal;
    if (kelas) { st.kelas = kelas; if (!st.diterimaKelas) st.diterimaKelas = kelas; }
    const selTh = cTahun >= 0 ? String(row[cTahun] || '').trim() : '';
    const thAwal = /\d{4}\s*\/\s*\d{4}/.test(selTh) ? selTh.replace(/\s/g, '') : tahunDraf;
    const plan = rencanaSemester(st, thAwal, maksSem);

    let terisi = 0;
    kolom.forEach(k => {
      const teks = String(row[k.i] == null ? '' : row[k.i]).trim();
      if (!teks) return;
      const v = numOf(teks);
      if (v === null) { hasil.dilewati++; return; }
      const p = plan[k.k - 1];
      if (!p) return;
      const kunci = p.tahun + '|' + p.semester;
      const baru = !st.records[kunci];
      const rec = ensureRecord(st, kunci);
      rec.kelas = p.kelas;
      rec.tingkatanManual = false;
      rec.tingkatan = tingkatanDariKelas(p.kelas) || rec.tingkatan;
      rec.nilai[k.key] = v;
      if (baru) hasil.semester++;
      hasil.nilai++;
      terisi++;
    });
    if (terisi) {
      const akhir = plan[plan.length - 1];
      st.aktif = akhir.tahun + '|' + akhir.semester;
    }
  }
}

/* Kelas untuk satu tahun & semester, diambil dari data yang sudah ada.
   Dipakai tab Capaian yang tidak memuat nama siswa. */
function kelasUntukTahunSemester(tahun, semester) {
  let kelas = '';
  DB.students.forEach(st => {
    if (kelas) return;
    const r = recDari(st, tahun, semester);
    if (r && r.kelas) kelas = String(r.kelas).trim();
  });
  if (kelas) return kelas;
  const st = DB.students[0];
  if (!st) return '';
  const keys = recList(st).sort();
  if (keys.length) {
    const dasar = keys[0].split('|')[0];
    const plan = rencanaSemester(st, dasar, 12);
    const p = plan.find(x => x.tahun === tahun && x.semester === semester);
    if (p) return p.kelas;
  }
  return kelasSiswa(st) || '';
}

function imporCapaianSheet(rows, hasil) {
  const paket = paketAktifApp();
  const mapel = daftarMapel(paket);

  /* Format bersih: kolom 1 Semester, kolom 2 Tahun Pelajaran, lalu satu kolom per mapel.
     Satu baris = satu semester, tanpa nama siswa. */
  const hBersih = rows.findIndex(r => r && norm(r[0]) === 'semester' && r.some(c => norm(c) === 'tahunpelajaran'));
  if (hBersih >= 0) {
    const kepala = rows[hBersih];
    const head = kepala.map(norm);
    const cTahun = head.indexOf('tahunpelajaran');
    const kolomMapel = [];
    for (let i = 1; i < head.length; i++) {
      if (i === cTahun) continue;
      const key = matchMapel(kepala[i], mapel);
      if (key) kolomMapel.push({ i, key });
    }
    if (!DB.capaianUmum) DB.capaianUmum = {};
    for (let r = hBersih + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || barisKosong(row)) continue;
      const selSem = String(row[0] || '');
      const sem = /genap/i.test(selSem) ? 'Genap' : (/ganjil/i.test(selSem) ? 'Ganjil' : '');
      const mth = String(cTahun >= 0 ? (row[cTahun] == null ? '' : row[cTahun]) : '').match(/(\d{4})\s*\/\s*(\d{4})/);
      if (!sem || !mth) continue;
      const tahun = mth[1] + '/' + mth[2];
      const kelas = kelasUntukTahunSemester(tahun, sem);
      if (!kelas) continue;
      const kunci = kunciCapaianUmum(kelas, sem);
      const grup = DB.capaianUmum[kunci] || {};
      let ada = false;
      kolomMapel.forEach(k => {
        const teks = denganAwalanPesertaDidik(row[k.i]);
        if (!teks) return;
        const lama = grup[k.key] || '';
        grup[k.key] = teks;
        ada = true;
        hasil.capaian++;
        /* isian siswa yang masih sama dengan teks lama atau baru dibuang
           supaya siswa ikut memakai kalimat bersama ini */
        DB.students.forEach(st => {
          Object.keys(st.records || {}).forEach(rk => {
            const rec = st.records[rk];
            if (!rec || !rec.capaian || rec.capaian[k.key] == null) return;
            if (kunciCapaianUmum(rec.kelas, rec.semester) !== kunci) return;
            const isi = String(rec.capaian[k.key]).trim();
            if (isi === teks || (lama && isi === denganAwalanPesertaDidik(lama))) delete rec.capaian[k.key];
          });
        });
      });
      if (ada) DB.capaianUmum[kunci] = grup;
    }
    return;
  }

  const hIdxBaru = rows.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  const hIdxLama = rows.findIndex(r => r.some(c => norm(c) === 'capaian') && r.some(c => norm(c) === 'matapelajaran'));

  /* Format baru: satu baris per siswa, kolom per mapel & semester. */
  if (hIdxBaru >= 0 && (hIdxLama < 0 || hIdxBaru < hIdxLama)) {
    const head = rows[hIdxBaru].map(norm);
    const cNisn = head.indexOf('nisn');
    const cNipd = kolomCari(head, ['nipd', 'nis']);
    const cNama = head.indexOf('nama');
    const cKelas = head.indexOf('kelas');
    const cTahun = kolomCari(head, ['tahunawal', 'tahunpelajaranawal', 'tahunpelajaran', 'tahun']);
    let jmlDraf = jumlahSemesterDraf();
    for (let r = 0; r < hIdxBaru; r++) {
      const sel = rows[r] || [];
      for (let i = 0; i < sel.length - 1; i++) {
        if (/^jumlahsemester/.test(norm(sel[i]))) {
          const n = parseInt(String(sel[i + 1] || '').replace(/\D/g, ''), 10);
          if (n === 6 || n === 12) jmlDraf = n;
        }
      }
    }
    const kolom = kolomNilai6(rows, hIdxBaru, mapel, jmlDraf);
    if (!kolom.length) return;
    let tahunDraf = '';
    let kelasAwal = '';
    for (let r = 0; r < hIdxBaru; r++) {
      const sel = rows[r] || [];
      for (let i = 0; i < sel.length - 1; i++) {
        const label = norm(sel[i]);
        if (/^tahunawal/.test(label) || /^tahunpelajaran/.test(label)) {
          const m = String(sel[i + 1] || '').match(/(\d{4})\s*\/\s*(\d{4})/);
          if (m && (!tahunDraf || /^tahunawal/.test(label))) tahunDraf = m[1] + '/' + m[2];
        }
        if (/^kelasawal/.test(label)) {
          const k = String(sel[i + 1] || '').trim();
          const nk = parseInt(k, 10);
          kelasAwal = (nk >= 1 && nk < ROMAN.length) ? ROMAN[nk] : k;
        }
      }
    }
    if (!tahunDraf) tahunDraf = tahunSekarang();
    const maksSem = kolom.reduce((a, k) => Math.max(a, k.k), 6);

    for (let i = hIdxBaru + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || barisKosong(row)) continue;
      if (barisBukanSiswa(row, cNama)) continue;
      const nama = cNama >= 0 ? String(row[cNama] || '').trim() : '';
      const nisn = cNisn >= 0 ? String(row[cNisn] || '').replace(/\D/g, '') : '';
      const nipd = cNipd >= 0 ? String(row[cNipd] || '').trim() : '';
      if (!nama && !nisn && !nipd) continue;
      if (!kolom.some(k => String(row[k.i] == null ? '' : row[k.i]).trim())) continue;

      let st = cariSiswaDraft(nisn, nama, nipd);
      if (!st) {
        if (!nama) continue;
        st = buatSiswaBaru();
        tandaiSiswaDariBerkas(st);
        st.nama = nama;
        st.nisn = nisn;
        st.nipd = nipd || nisn;
        hasil.siswaBaru++;
      }
      const kelas = (cKelas >= 0 ? String(row[cKelas] || '').trim() : '') || kelasAwal;
      if (kelas) { st.kelas = kelas; if (!st.diterimaKelas) st.diterimaKelas = kelas; }
      const selTh = cTahun >= 0 ? String(row[cTahun] || '').trim() : '';
      const thAwal = /\d{4}\s*\/\s*\d{4}/.test(selTh) ? selTh.replace(/\s/g, '') : tahunDraf;
      const plan = rencanaSemester(st, thAwal, maksSem);

      kolom.forEach(k => {
        const teks = String(row[k.i] == null ? '' : row[k.i]).trim();
        if (!teks) return;
        const p = plan[k.k - 1];
        if (!p) return;
        const rec = ensureRecord(st, p.tahun + '|' + p.semester);
        if (capaianSamaUmum(paket, k.key, rec.kelas, rec.semester, teks)) return;
        rec.capaian[k.key] = teks;
        hasil.capaian++;
      });
    }
    return;
  }

  /* Format lama: satu baris = satu siswa, satu mapel, satu semester. */
  const hIdx = hIdxLama;
  if (hIdx < 0) return;
  const head = rows[hIdx].map(norm);
  const cNisn = kolomCari(head, ['nisn']);
  const cNipd = kolomCari(head, ['nipd', 'nis']);
  const cNama = kolomCari(head, ['nama']);
  const cTahun = kolomCari(head, ['tahunpelajaran']);
  const cSem = kolomCari(head, ['semester']);
  const cMapel = kolomCari(head, ['matapelajaran', 'mapel']);
  const cCap = kolomCari(head, ['capaian', 'capaiankompetensi']);
  if (cCap < 0 || cMapel < 0) return;
  const tahunAktif = tahunSekarang();

  for (let i = hIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || barisKosong(row)) continue;
    const teks = String(row[cCap] || '').trim();
    if (!teks) continue;
    const key = matchMapel(row[cMapel], mapel);
    if (!key) continue;
    const st = cariSiswaDraft(
      cNisn >= 0 ? String(row[cNisn] || '').replace(/\D/g, '') : '',
      cNama >= 0 ? String(row[cNama] || '').trim() : '',
      cNipd >= 0 ? String(row[cNipd] || '').trim() : ''
    );
    if (!st) continue;
    tandaiSiswaDariBerkas(st);
    const th = cTahun >= 0 && String(row[cTahun] || '').trim() ? String(row[cTahun]).trim() : tahunAktif;
    const sem = cSem >= 0 && /genap/i.test(String(row[cSem] || '')) ? 'Genap' : 'Ganjil';
    ensureRecord(st, th + '|' + sem).capaian[key] = teks;
    hasil.capaian++;
  }
}

function imporKkmSheet(rows, hasil) {
  const hIdx = rows.findIndex(r => r.some(c => norm(c) === 'kkm'));
  if (hIdx < 0) return;
  const head = rows[hIdx].map(norm);
  const cMapel = kolomCari(head, ['matapelajaran', 'mapel']);
  const cKkm = kolomCari(head, ['kkm']);
  if (cMapel < 0 || cKkm < 0) return;
  const mapel = daftarMapel(paketAktifApp());

  for (let i = hIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || barisKosong(row)) continue;
    const key = matchMapel(row[cMapel], mapel);
    const v = numOf(row[cKkm]);
    if (!key || v === null) continue;
    DB.students.forEach(st => Object.keys(st.records || {}).forEach(k => { ensureRecord(st, k).kkm[key] = v; }));
    hasil.kkm++;
  }
}

/* Baca nama paket dari judul di berkas (mis. "DRAFT RAPOR DIGITAL — Paket C (IPS)"). */
function paketDariBerkas(wb) {
  const teks = [];
  (wb.SheetNames || []).forEach(n => {
    const ws = wb.Sheets[n];
    if (!ws || !ws['!ref']) return;
    const r = XLSX.utils.decode_range(ws['!ref']);
    for (let R = r.s.r; R <= Math.min(r.e.r, r.s.r + 3); R++) {
      for (let C = r.s.c; C <= Math.min(r.e.c, 8); C++) {
        const c = ws[XLSX.utils.encode_cell({ r: R, c: C })];
        if (c && c.v) teks.push(String(c.v));
      }
    }
  });
  const t = norm(teks.join(' '));
  if (/paketcsmaips/.test(t)) return 'C-IPS';
  if (/paketcsmaipa/.test(t)) return 'C-IPA';
  if (/paketb/.test(t)) return 'B';
  if (/paketa/.test(t)) return 'A';
  return '';
}

function imporWorkbook(buf) {
  const status = (sumberUnggahTerakhir === '#fileSiswaXlsx' && $('#statusSiswa'))
    ? $('#statusSiswa') : $('#statusDraft');
  let wb;
  try {
    wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
  } catch (e) {
    status.className = 'status err';
    status.textContent = 'Berkas Excel tidak bisa dibaca. Pastikan berkas .xlsx dan tidak sedang dibuka di Excel.';
    return;
  }

  const ada = ['siswa', 'nilai6', 'nilai', 'nilaiAlt', 'capaian', 'kkm'].filter(k => sheetDari(wb, SHEET[k]));
  if (!ada.length) {
    status.className = 'status err';
    status.textContent = 'Berkas ini bukan draft rapor. Unduh dulu draft dari tombol di atas, isi, lalu unggah berkas itu.';
    return;
  }

  /* Cegah data masuk ke paket yang salah: berkas Paket C diunggah di Paket A = data hilang. */
  const paketBerkas = paketDariBerkas(wb);
  const paketIni = PAKET_APP || paketAktifApp();
  if (paketBerkas && paketIni && paketBerkas !== paketIni) {
    status.className = 'status err';
    status.innerHTML = 'Berkas ini untuk <b>' + esc(PAKET_LABEL[paketBerkas]) + '</b>, tetapi aplikasi sedang membuka <b>' +
      esc(PAKET_LABEL[paketIni]) + '</b>. Buka dulu <a href="rapor.html?paket=' + encodeURIComponent(paketBerkas) + '">' +
      esc(PAKET_LABEL[paketBerkas]) + '</a>, lalu unggah berkas ini di sana.';
    return;
  }

  const hasil = { siswaBaru: 0, siswaUbah: 0, nilai: 0, semester: 0, capaian: 0, kkm: 0, dilewati: 0, siswaDihapus: 0 };
  const wsSiswa = sheetDari(wb, SHEET.siswa);
  /* Excel yang diunggah menggantikan daftar siswa lama: siswa yang tidak
     ada di Excel baru disisihkan setelah pengguna menyetujui. Snapshot
     disimpan dulu supaya bisa dibatalkan. */
  const snapshotSiswa = JSON.parse(JSON.stringify(DB.students || []));
  const siswaLama = DB.students.slice();
  fileSedangDiimpor = new Set();
  if (wsSiswa) imporSiswaSheet(barisSheet(wsSiswa), hasil);
  const wsN6 = sheetDari(wb, SHEET.nilai6) || sheetDari(wb, SHEET.nilaiAlt);
  if (wsN6) imporNilai6Sheet(lengkapiDariDataSiswa(barisSheet(wsN6, wsSiswa), wsSiswa), hasil);
  const wsN = sheetDari(wb, SHEET.nilai);
  if (wsN) {
    const rowsN = lengkapiDariDataSiswa(barisSheet(wsN, wsSiswa), wsSiswa);
    const hN = rowsN.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
    const formatBaruNilai = hN >= 0 && (rowsN[hN] || []).some(c => /[—–-]\s*\d{1,2}\s*$/.test(String(c || '')));
    /* Format baru sama isinya dengan tab Nilai 6 Semester: cukup dibaca sekali. */
    if (!(formatBaruNilai && wsN6)) imporNilaiSheet(rowsN, hasil);
  }
  if (sheetDari(wb, SHEET.capaian)) imporCapaianSheet(barisSheet(sheetDari(wb, SHEET.capaian), wsSiswa), hasil);
  if (sheetDari(wb, SHEET.kkm)) imporKkmSheet(barisSheet(sheetDari(wb, SHEET.kkm)), hasil);
  const adaDiBerkas = fileSedangDiimpor;
  fileSedangDiimpor = null;

  const batalkanImpor = pesan => {
    DB.students = snapshotSiswa;
    fileSedangDiimpor = null;
    if (!DB.students.find(x => x.id === ui.sid) && DB.students[0]) ui.sid = DB.students[0].id;
    save(); renderAll();
    status.className = 'status err';
    status.textContent = pesan;
    toast(pesan, 'err');
  };

  if (wsSiswa) {
    if (!adaDiBerkas.size) {
      batalkanImpor('Tab Data Siswa pada Excel ini kosong atau tidak terbaca, jadi daftar siswa lama tidak diganti. Pastikan baris judul berisi kolom Nama, lalu unggah lagi.');
      return;
    }
    const lamaTidakAda = siswaLama.filter(st => !adaDiBerkas.has(st.id));
    if (lamaTidakAda.length) {
      const contoh = lamaTidakAda.slice(0, 8).map(st => st.nama || '(tanpa nama)').join(', ');
      const ok = confirm('Excel ini berisi ' + adaDiBerkas.size + ' siswa.\n\n' +
        lamaTidakAda.length + ' siswa lama tidak ada di Excel ini dan akan dihapus dari aplikasi:\n' +
        contoh + (lamaTidakAda.length > 8 ? ', dan lain-lain.' : '.') +
        '\n\nLanjutkan mengganti daftar siswa dengan Excel ini?');
      if (!ok) {
        batalkanImpor('Unggahan dibatalkan. Daftar siswa lama tetap seperti semula.');
        return;
      }
      hasil.siswaDihapus = sisihkanSiswaLama(adaDiBerkas);
      if (!DB.students.find(x => x.id === ui.sid) && DB.students[0]) ui.sid = DB.students[0].id;
    }
  }

  save();
  renderAll();

  const bagian = [];
  if (hasil.siswaBaru) bagian.push(hasil.siswaBaru + ' siswa baru');
  if (hasil.siswaUbah) bagian.push(hasil.siswaUbah + ' siswa diperbarui');
  if (hasil.nilai) bagian.push(hasil.nilai + ' nilai');
  if (hasil.semester) bagian.push(hasil.semester + ' semester baru');
  if (hasil.capaian) bagian.push(hasil.capaian + ' capaian');
  if (hasil.kkm) bagian.push(hasil.kkm + ' KKM');
  if (hasil.siswaDihapus) bagian.push(hasil.siswaDihapus + ' siswa lama diganti');
  const sukses = bagian.length > 0;
  const lewat = hasil.dilewati
    ? ' ' + hasil.dilewati + ' nilai dilewati (isi harus angka 0-100).'
    : '';

  status.className = 'status ' + (sukses ? 'ok' : 'warn');
  status.textContent = (sukses
    ? 'Excel dimuat — ' + bagian.join(', ') + '. Data langsung tampil di aplikasi.'
    : 'Berkas terbaca, tetapi belum ada data terisi. Pastikan angka nilai diisi pada tab Daftar Nilai.') + lewat;
  toast(sukses ? 'Excel berhasil dimuat.' : 'Excel terbaca, tetapi belum ada data terisi.', sukses ? 'ok' : 'err');
}

function imporBerkasDraft(f, sumber) {
  if (!f) return;
  sumberUnggahTerakhir = sumber || '';
  if (/\.(xlsx|xlsm|xlsb|xls)$/i.test(f.name)) {
    if (!xlsxSiap()) { toast('Pustaka Excel belum termuat. Muat ulang halaman lalu coba lagi.', 'err'); return; }
    const fr = new FileReader();
    fr.onload = () => imporWorkbook(fr.result);
    fr.readAsArrayBuffer(f);
    return;
  }
  const fr = new FileReader();
  fr.onload = () => {
    const text = String(fr.result || '');
    const kepala = text.split('\n').slice(0, 8).join('\n');
    if (/daftar nilai/i.test(kepala) || (/nisn/i.test(kepala) && /nama/i.test(kepala))) applyDraft(text);
    else {
      const inp = $('#pasteGrid tbody [data-paste="nisn"]');
      if (inp) {
        inp.focus();
        isiBlokPaste(text, inp);
        toast('Teks dimasukkan ke tabel tempel nilai. Klik Terapkan & Simpan.', 'ok');
      } else {
        const box = $('#pasteSiswa');
        if (box) box.value = text;
      }
    }
  };
  fr.readAsText(f);
}

/* Cari siswa: NISN dulu, lalu NIPD, lalu nama. Nama dicocokkan tanpa
   spasi/tanda baca supaya "TASYA P. PAKPAHAN" tetap ketemu. */
function cariSiswaDraft(nisn, nama, nis) {
  const nn = String(nisn || '').replace(/\D/g, '');
  const ni = String(nis || '').replace(/\D/g, '');
  const nm = norm(nama);
  const siswa = DB.students;
  let st = nn ? siswa.find(x => String(x.nisn || '').replace(/\D/g, '') === nn) : null;
  if (!st && ni) st = siswa.find(x => String(x.nipd || '').replace(/\D/g, '') === ni);
  if (!st && nm) st = siswa.find(x => norm(x.nama) === nm);
  if (!st && nm && nm.length >= 6) {
    st = siswa.find(x => {
      const a = norm(x.nama);
      return a && Math.min(a.length, nm.length) >= 6 && (a.includes(nm) || nm.includes(a));
    });
  }
  return st || null;
}

function applyDraft(text) {
  const rows = bacaTabelTeks(text);
  const status = $('#statusDraft');
  if (rows.length < 3) { status.className = 'status err'; status.textContent = 'Draft kosong atau tidak terbaca.'; return; }

  const hIdx = rows.findIndex(r => norm(r[0]) === 'no' && r.some(c => norm(c) === 'nama'));
  if (hIdx < 0) {
    status.className = 'status err';
    status.textContent = 'Baris judul "No, NIS, NISN, Nama" tidak ditemukan. Unduh ulang draft terbaru, lalu isi draft itu.';
    return;
  }

  let tahun = '';
  for (let i = 0; i < hIdx; i++) {
    if (norm(rows[i][0]) === 'tahunpelajaran' && rows[i][1]) tahun = String(rows[i][1]).trim();
  }
  const tahunAktif = tahun || (activeRec() || {}).tahun || '2025/2026';

  const head = rows[hIdx].map(norm);
  const colNis = head.indexOf('nis');
  const colNisn = head.indexOf('nisn');
  const colNama = head.indexOf('nama');
  const colKelas = head.indexOf('kelas');
  const sub = rows[hIdx + 1] || [];
  const mapel = daftarMapel(paketAktifApp());

  const kolom = [];
  for (let i = (colNama >= 0 ? colNama : 3) + 1; i < rows[hIdx].length; i++) {
    const label = String(rows[hIdx][i] || '').trim() || String(rows[hIdx][i - 1] || '').trim();
    const key = matchMapel(label, mapel);
    if (!key) continue;
    const sem = /genap/i.test(norm(sub[i] || '')) ? 'Genap' : 'Ganjil';
    kolom.push({ i, key, sem });
  }
  if (!kolom.length) {
    status.className = 'status err';
    status.textContent = 'Kolom mata pelajaran tidak dikenali pada draft. Pastikan nama mapel di baris judul tidak diubah.';
    return;
  }

  let siswaTersentuh = 0, nilaiBaru = 0, siswaBaru = 0;
  const snapshotSiswa = JSON.parse(JSON.stringify(DB.students || []));
  const siswaLamaDraft = DB.students.slice();
  fileSedangDiimpor = new Set();

  for (let ri = hIdx + 2; ri < rows.length; ri++) {
    const row = rows[ri];
    const c0 = norm(row[0]);
    if (c0.indexOf('kkm') === 0 || c0.indexOf('capaian') === 0) break;
    if (barisKosong(row)) continue;

    const nisn = colNisn >= 0 ? String(row[colNisn] || '').trim() : '';
    const nama = colNama >= 0 ? String(row[colNama] || '').trim() : '';
    const nis = colNis >= 0 ? String(row[colNis] || '').trim() : '';
    if (!nama && !nisn && !nis) continue;

    let st = cariSiswaDraft(nisn, nama, nis);
    if (!st) {
      if (!nama) continue;
      st = buatSiswaBaru();
      tandaiSiswaDariBerkas(st);
      st.nama = nama;
      st.nisn = nisn;
      st.nipd = nis || nisn;
      siswaBaru++;
    }
    tandaiSiswaDariBerkas(st);
    if (nama && !st.nama) st.nama = nama;
    if (nisn && !st.nisn) st.nisn = nisn;

    const kelas = colKelas >= 0 ? String(row[colKelas] || '').trim() : '';
    let terisi = 0;
    kolom.forEach(k => {
      const v = numOf(row[k.i]);
      if (v === null) return;
      const rec = ensureRecord(st, tahunAktif + '|' + k.sem);
      if (kelas) rec.kelas = kelas;
      rec.nilai[k.key] = v;
      nilaiBaru++;
      terisi++;
    });
    if (terisi) {
      siswaTersentuh++;
      const kGanjil = tahunAktif + '|Ganjil';
      if (!st.aktif) st.aktif = st.records[kGanjil] ? kGanjil : (Object.keys(st.records)[0] || kGanjil);
    }
  }

  // ---- KKM per mata pelajaran ----
  let kkmBaru = 0;
  const kIdx = rows.findIndex(r => norm(r[0]) === 'kkmpermatapelajaran');
  if (kIdx >= 0) {
    for (let i = kIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (barisKosong(r)) continue;
      if (norm(r[0]) === 'capaiankompetensi') break;
      const key = matchMapel(r[0], mapel);
      const v = numOf(r[1]);
      if (!key || v === null) continue;
      DB.students.forEach(st => Object.keys(st.records || {}).forEach(k => { ensureRecord(st, k).kkm[key] = v; }));
      kkmBaru++;
    }
  }

  // ---- capaian kompetensi ----
  let capBaru = 0;
  const cIdx = rows.findIndex(r => norm(r[0]) === 'capaiankompetensi');
  if (cIdx >= 0) {
    for (let i = cIdx + 1; i < rows.length; i++) {
      const r = rows[i];
      if (barisKosong(r)) continue;
      if (norm(r[0]) === 'nisn' || norm(r[1]) === 'nama') continue;
      const nisn = String(r[0] || '').trim();
      const nama = String(r[1] || '').trim();
      const th = String(r[2] || '').trim() || tahunAktif;
      const sem = /genap/i.test(String(r[3] || '')) ? 'Genap' : 'Ganjil';
      const key = matchMapel(r[4], mapel);
      const teks = String(r[5] || '').trim();
      if (!key || !teks) continue;
      const st = cariSiswaDraft(nisn, nama, '');
      if (!st) continue;
      ensureRecord(st, th + '|' + sem).capaian[key] = teks;
      capBaru++;
    }
  }

  const adaDiDraft = fileSedangDiimpor;
  fileSedangDiimpor = null;
  if (adaDiDraft && adaDiDraft.size) {
    const lamaTidakAdaDraft = siswaLamaDraft.filter(st => !adaDiDraft.has(st.id));
    if (lamaTidakAdaDraft.length) {
      const contohDraft = lamaTidakAdaDraft.slice(0, 8).map(st => st.nama || '(tanpa nama)').join(', ');
      const lanjutDraft = confirm('Draft ini berisi ' + adaDiDraft.size + ' siswa.\n\n' +
        lamaTidakAdaDraft.length + ' siswa lama tidak ada di draft ini dan akan dihapus dari aplikasi:\n' +
        contohDraft + (lamaTidakAdaDraft.length > 8 ? ', dan lain-lain.' : '.') +
        '\n\nLanjutkan mengganti daftar siswa dengan draft ini?');
      if (!lanjutDraft) {
        DB.students = snapshotSiswa;
        if (!DB.students.find(x => x.id === ui.sid) && DB.students[0]) ui.sid = DB.students[0].id;
        save(); renderSiswaList(); renderSiswaForm(); renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview();
        status.className = 'status err';
        status.textContent = 'Unggahan dibatalkan. Daftar siswa lama tetap seperti semula.';
        return;
      }
      sisihkanSiswaLama(adaDiDraft);
      if (!DB.students.find(x => x.id === ui.sid) && DB.students[0]) ui.sid = DB.students[0].id;
    }
  }

  save();
  renderSiswaList(); renderSiswaForm(); renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview();

  const bagian = [];
  if (siswaTersentuh) bagian.push(siswaTersentuh + ' siswa');
  if (nilaiBaru) bagian.push(nilaiBaru + ' nilai');
  if (kkmBaru) bagian.push(kkmBaru + ' KKM');
  if (capBaru) bagian.push(capBaru + ' capaian');

  status.className = 'status ' + ((nilaiBaru || capBaru) ? 'ok' : 'err');
  status.textContent = (nilaiBaru || capBaru)
    ? 'Draft dimuat: ' + bagian.join(', ') + (siswaBaru ? ', ' + siswaBaru + ' siswa baru dibuat' : '') + '.'
    : 'Tidak ada nilai yang terbaca. Pastikan angkanya 0-100 dan kolom mapel tidak digeser.';
}

/* =========================================================
   EVENT
   ========================================================= */
/* Menu dirapikan: kartu draft Excel pindah ke menu otomatis,
   dan menu "Alat Bantu" dilebur ke menu yang sesuai. */
function susunMenu() {
  const nilai = document.querySelector('.pane[data-pane="nilai"]');
  const otomatis = document.querySelector('.pane[data-pane="nilaiotomatis"]');
  if (nilai && otomatis) {
    const kartu = Array.from(nilai.querySelectorAll('.card')).find(c => c.querySelector('#btnUnduhDraft'));
    if (kartu) otomatis.appendChild(kartu);
  }
  const alat = document.querySelector('.pane[data-pane="alat"]');
  if (alat) alat.remove();
}

function initEvents() {
  susunMenu();

  // tab
  $('#nav').addEventListener('click', e => {
    const btn = e.target.closest('button[data-tab]');
    if (!btn) return;
    ui.tab = btn.dataset.tab;
    document.body.dataset.tab = ui.tab;
    $$('#nav button').forEach(b => b.classList.toggle('active', b === btn));
    $$('.pane').forEach(p => { p.hidden = p.dataset.pane !== ui.tab; });
    if (ui.tab === 'siswa') { renderSiswaList(); renderSiswaForm(); }
    if (ui.tab === 'nilai') { renderRecForm(); renderNilaiEditor(); renderEkskulForm(); }
    if (ui.tab === 'desain') renderDesain();
    if (ui.tab === 'cetak') { syncPreviewSelects(); syncPrintControls(); }
    if (ui.tab === 'rekap') renderRekap();
    if (ui.tab === 'sekolah') { renderSchoolForm(); bukaSub(''); }
  });

  // alur langkah di atas: klik angka untuk pindah menu
  const alur = $('#alurBar');
  if (alur) alur.addEventListener('click', e => {
    const b = e.target.closest('button[data-go]');
    if (!b) return;
    const target = $('#nav button[data-tab="' + b.dataset.go + '"]');
    if (target) target.click();
  });

  // pilihan bertahap di menu 1 supaya tampilan tidak menumpuk
  $$('#submenuSekolah .sub-item').forEach(b => b.addEventListener('click', () => bukaSub(b.dataset.sub)));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => bukaSub('')));
  $$('[data-save]').forEach(b => b.addEventListener('click', () => {
    save();
    renderSchoolForm(); renderTtdGambar(); renderPreview();
    bukaSub('');
    toast('Tersimpan.', 'ok');
  }));

  // input sekolah
  document.addEventListener('input', e => {
    const g = e.target.dataset.grid;
    if (g) {
      const s = DB.students.find(x => x.id === e.target.dataset.id);
      if (!s) return;
      s[g] = e.target.value;
      if (g === 'kelas') {
        s.kelas = e.target.value;
        ensureRecord(s).kelas = e.target.value;
      }
      save(); schedulePreview();
      return;
    }
    const k = e.target.dataset.school;
    if (k) {
      DB.school[k] = e.target.type === 'number' ? Number(e.target.value) : e.target.value;
      save(); schedulePreview();
    }
    const waliField = e.target.dataset.wali;
    if (waliField) {
      const th = e.target.dataset.tahun;
      DB.school.waliKelasTahun = DB.school.waliKelasTahun || {};
      DB.school.waliKelasTahun[th] = Object.assign({}, DB.school.waliKelasTahun[th], { [waliField]: e.target.value });
      save(); schedulePreview();
    }
    const sk = e.target.dataset.siswa;
    if (sk) {
      const s = activeSiswa(); if (!s) return;
      s[sk] = e.target.value;
      save(); renderSiswaList(); schedulePreview();
    }
    const rk = e.target.dataset.rec;
    if (rk) {
      const s = activeSiswa(); if (!s) return;
      const rec = activeRec(); if (!rec) return;
      const kunciLama = s.aktif;
      const nilaiLama = rec[rk];
      rec[rk] = e.target.value;
      if (rk === 'tingkatan') rec.tingkatanManual = true;
      if (rk === 'kelas') { rec.kelas = e.target.value; if (!rec.tingkatanManual) rec.tingkatan = tingkatanDariKelas(e.target.value) || rec.tingkatan; }
      /* Tahun: simpan teksnya saja saat mengetik. Kunci semester baru
         diganti setelah kolom ditinggalkan, supaya tahun tidak pernah
         tersimpan setengah jadi seperti "2023/202" dan tidak ada
         semester kembar di daftar. */
      if (rk === 'tahun') {
        save(); schedulePreview();
        return;
      }
      /* Semester: ganti kunci catatan, agar tetap sinkron. */
      if (rk === 'semester') {
        const th = rapikanTahun(rec.tahun) || String(rec.tahun || '').trim();
        const sm = rec.semester === 'Genap' ? 'Genap' : 'Ganjil';
        if (!th) {
          save();
          return;
        }
        const kunciBaru = th + '|' + sm;
        if (kunciBaru !== kunciLama) {
          if (s.records[kunciBaru]) {
            /* Semester tujuan sudah ada: buka catatan itu.
               Catatan lama tidak diubah, jadi kunci dan isinya tetap cocok. */
            s.aktif = kunciBaru;
            ui.previewSemua = false;
            save(); schedulePreview();
            renderTanggalCetak(); syncPreviewSelects();
            renderRecForm(); renderNilaiEditor(); renderEkskulForm();
            return;
          }
          s.records[kunciBaru] = rec;
          delete s.records[kunciLama];
          s.aktif = kunciBaru;
        }
        rec.semester = sm;
        save(); schedulePreview();
        renderTanggalCetak(); syncPreviewSelects();
        renderNilaiEditor(); renderEkskulForm(); renderRecForm();
        return;
      }
      save(); schedulePreview();
      if (rk === 'kelas') { renderSiswaList(); renderNilaiEditor(); }
    }
    const nk = e.target.dataset.nilai;
    if (nk) {
      const rec = activeRec(); if (!rec) return;
      const v = e.target.value;
      if (v === '') delete rec.nilai[nk]; else rec.nilai[nk] = Number(v);
      const cell = e.target.closest('tr').querySelector('.col-pred');
      if (cell) cell.textContent = predikat(v, DB.school);
      save(); schedulePreview();
    }
    const kk = e.target.dataset.kkm;
    if (kk) {
      const rec = activeRec(); if (!rec) return;
      if (e.target.value === '') delete rec.kkm[kk]; else rec.kkm[kk] = Number(e.target.value);
      save(); schedulePreview();
    }
    const ck = e.target.dataset.cap;
    if (ck) {
      const rec = activeRec(); if (!rec) return;
      rec.capaian[ck] = e.target.value;
      save(); schedulePreview();
    }
    const en = e.target.dataset.ekskulNama;
    if (en != null) {
      const rec = activeRec();
      rec.ekskul[Number(en)].nama = e.target.value;
      save(); schedulePreview();
    }
    const ek = e.target.dataset.ekskulKet;
    if (ek != null) {
      const rec = activeRec();
      const item = rec && rec.ekskul ? rec.ekskul[Number(ek)] : null;
      const teks = e.target.value;
      if (item) {
        item.keterangan = teks;
        tulisKeteranganEkskulBersama(rec, item.nama, teks);
        terapkanKeteranganEkskulKeSemua(rec, item.nama, teks);
      }
      save(); schedulePreview();
    }
    const ep = e.target.dataset.ekskulPred;
    if (ep != null) {
      const rec = activeRec();
      rec.ekskul[Number(ep)].predikat = e.target.value.toUpperCase();
      save(); schedulePreview();
    }
    const ab = e.target.dataset.abs;
    if (ab) {
      const rec = activeRec();
      rec.absensi[ab] = e.target.value;
      save(); schedulePreview();
    }
    if (e.target.hasAttribute('data-catatan')) {
      const rec = activeRec();
      rec.catatan = e.target.value;
      save(); schedulePreview();
    }
  });

  /* Selama kolom Tahun Pelajaran diisi, tahun tidak disamakan dengan kunci. */
  document.addEventListener('focusin', e => {
    if (e.target && e.target.dataset && e.target.dataset.rec === 'tahun') editTahun = true;
  });
  document.addEventListener('focusout', e => {
    if (e.target && e.target.dataset && e.target.dataset.rec === 'tahun') {
      setTimeout(() => { editTahun = false; }, 0);
    }
  });

  /* Tahun pelajaran dirapikan saat kolom ditinggalkan, bukan saat mengetik. */
  document.addEventListener('change', e => {
    if (!e.target || e.target.dataset.rec !== 'tahun') return;
    editTahun = false;
    const ketik = String(e.target.value || '');
    const s = activeSiswa(); const rec = activeRec();
    if (!s || !rec) return;
    const [kTh, kSm] = String(s.aktif || '').split('|');
    let th = rapikanTahun(ketik);
    if (!th) {
      /* Hanya 4 angka: anggap tahun awal, contoh 2026 → 2026/2027. */
      const satu = ketik.trim().match(/^(\d{4})$/);
      if (satu) th = satu[1] + '/' + (Number(satu[1]) + 1);
    }
    if (!th) {
      rec.tahun = kTh || '';
      e.target.value = rec.tahun;
      toast('Tahun pelajaran harus 4 angka / 4 angka, contoh 2025/2026. Isian dikembalikan.', 'err');
      return;
    }
    rec.tahun = th;
    e.target.value = th;
    const kunciBaru = th + '|' + (kSm || 'Ganjil');
    if (kunciBaru !== s.aktif && s.records[kunciBaru]) {
      rec.tahun = kTh || '';
      e.target.value = rec.tahun;
      toast('Semester ' + th + ' — ' + (kSm || 'Ganjil') + ' sudah ada.', 'err');
      return;
    }
    if (kunciBaru !== s.aktif) {
      s.records[kunciBaru] = rec;
      delete s.records[s.aktif];
      s.aktif = kunciBaru;
      save(); renderRecPick(); renderTanggalCetak(); syncPreviewSelects(); schedulePreview();
    }
  });

  // pilih / hapus siswa dari tabel
  $('#siswaGrid').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const s = DB.students.find(x => x.id === del.dataset.del);
      if (s && confirm('Hapus siswa “' + (s.nama || '') + '” beserta seluruh nilainya?')) {
        DB.students = DB.students.filter(x => x.id !== s.id);
        if (ui.sid === s.id) ui.sid = DB.students[0] ? DB.students[0].id : null;
        save(); renderSiswaList(); renderSiswaForm(); renderPreview();
      }
      return;
    }
    const row = e.target.closest('tr[data-row]');
    if (!row) return;
    ui.sid = row.dataset.row;
    $$('#siswaGrid tr[data-row]').forEach(tr => tr.classList.toggle('active', tr === row));
    renderSiswaForm(); renderPreview();
    if (ui.tab === 'nilai') { renderRecForm(); renderNilaiEditor(); renderEkskulForm(); }
  });

  $('#btnAddSiswa').addEventListener('click', () => {
    const s = buatSiswaBaru();
    ui.sid = s.id;
    ensureRecord(s);
    save(); renderSiswaList(); renderSiswaForm(); renderPreview();
    const inp = $('#siswaGrid tr[data-row="' + s.id + '"] input[data-grid="nama"]');
    if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center' }); }
  });

  // preview select
  $('#previewStudent').addEventListener('change', e => {
    ui.sid = e.target.value;
    const s = activeSiswa(); ensureRecord(s);
    save(); renderSiswaList(); renderSiswaForm(); renderPreview(); renderTanggalCetak();
    if (ui.tab === 'nilai') { renderRecForm(); renderNilaiEditor(); renderEkskulForm(); }
  });
  $('#previewRecord').addEventListener('change', e => {
    const s = activeSiswa(); if (!s) return;
    if (e.target.value === '__semua__') {
      ui.previewSemua = true;
      renderPreview();
      return;
    }
    ui.previewSemua = false;
    s.aktif = e.target.value;
    save(); renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview();
    renderSiswaList();
  });

  // hapus semester: yang dibuka saja, atau semua yang kosong
  document.addEventListener('click', e => {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('#btnHapusRec')) hapusSemesterAktif();
    if (e.target.closest('#btnHapusKosong')) hapusSemesterKosong();
    const btnHapusSmt = e.target.closest('[data-hapus-smt]');
    if (btnHapusSmt) {
      const s = activeSiswa();
      if (s) hapusSemesterUntuk(s, btnHapusSmt.dataset.hapusSmt, 'Hapus semester ');
      return;
    }
  });

  // semester berikutnya: lanjut sendiri dari semester terakhir
  $('#btnNewRec').addEventListener('click', () => {
    const s = activeSiswa(); if (!s) return;
    const keys = recList(s);
    const akhir = keys.length ? keys[keys.length - 1] : (s.aktif || '');
    let key = semesterBerikut(akhir);
    if (!key) {
      const kini = new Date().getFullYear();
      const th = rapikanTahun(activeRec().tahun) || (kini + '/' + (kini + 1));
      key = th + '|Genap';
    }
    if (s.records[key]) {
      openSemester(key);
      toast('Semester ' + key.replace('|', ' — ') + ' sudah ada. Semester itu dibuka.', 'ok');
      return;
    }
    const lalu = s.aktif && s.records[s.aktif] ? s.records[s.aktif] : null;
    const rec = newRecord(s);
    rec.tahun = key.split('|')[0];
    rec.semester = key.split('|')[1];
    if (lalu) {
      rec.kelas = lalu.kelas; rec.tingkatan = lalu.tingkatan;
      rec.kkm = Object.assign({}, lalu.kkm);
    }
    s.records[key] = rec;
    s.aktif = key;
    save(); renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview(); renderSiswaList(); renderTanggalCetak(); syncPreviewSelects();
    toast('Semester ' + key.replace('|', ' — ') + ' dibuka. Isi tanggal dan nilainya.', 'ok');
  });

  // salin struktur ke semester genap
  $('#btnBuatGenap').addEventListener('click', () => {
    const s = activeSiswa(); if (!s) return;
    const rec = ensureRecord(s);
    const tahun = rec.tahun || '2025/2026';
    const key = tahun + '|Genap';
    if (!s.records[key]) {
      const r = newRecord(s);
      r.tahun = tahun; r.semester = 'Genap';
      r.kelas = rec.kelas; r.tingkatan = rec.tingkatan;
      r.kkm = Object.assign({}, rec.kkm);
      s.records[key] = r;
    }
    s.aktif = key;
    save(); renderRecForm(); renderNilaiEditor(); renderEkskulForm(); renderPreview(); renderSiswaList();
    toast('Semester Genap siap diisi. Nilai dan capaian tinggal dimasukkan.', 'ok');
  });

  // draft excel: unduh & unggah
  $('#btnUnduhDraft').addEventListener('click', unduhDraft);
  ['#fileDraft', '#fileSiswaXlsx'].forEach(sel => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if (f) imporBerkasDraft(f, sel);
      e.target.value = '';
    });
  });

  // tombol copas
  $('#btnApplySiswa').addEventListener('click', applySiswaPaste);
  $('#btnApplyCapaian').addEventListener('click', applyCapaian);

  // capaian bersama: satu kalimat per mapel, dipakai semua siswa
  const btnCapUmum = $('#btnSimpanCapaianUmum');
  if (btnCapUmum) btnCapUmum.addEventListener('click', simpanCapaianUmum);
  const btnCapUmumHapus = $('#btnHapusCapaianUmum');
  if (btnCapUmumHapus) btnCapUmumHapus.addEventListener('click', kosongkanCapaianUmum);
  ['#capUmumKelas', '#capUmumSem'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('change', renderCapaianUmum);
  });

  // keterangan ekstrakurikuler bersama: satu kalimat per kegiatan
  const btnEkskulUmum = $('#btnSimpanEkskulUmum');
  if (btnEkskulUmum) btnEkskulUmum.addEventListener('click', simpanEkskulUmum);
  const btnEkskulUmumHapus = $('#btnHapusEkskulUmum');
  if (btnEkskulUmumHapus) btnEkskulUmumHapus.addEventListener('click', kosongkanEkskulUmum);
  ['#ekskulUmumKelas', '#ekskulUmumSem'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('change', renderEkskulUmum);
  });

  // daftar hadir semua siswa satu kelas
  const btnAbsensi = $('#btnSimpanAbsensi');
  if (btnAbsensi) btnAbsensi.addEventListener('click', simpanAbsensiGrid);
  const btnAbsensiNol = $('#btnNolAbsensi');
  if (btnAbsensiNol) btnAbsensiNol.addEventListener('click', isiNolAbsensi);
  ['#absensiKelas', '#absensiSem'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('change', renderAbsensiGrid);
  });

  // tabel tempel nilai (seperti Excel)
  const gridPaste = $('#pasteGrid');
  if (gridPaste) gridPaste.addEventListener('paste', tempelKeGrid);
  const btnPasteNilai = $('#btnApplyPasteNilai');
  if (btnPasteNilai) btnPasteNilai.addEventListener('click', terapkanPasteNilai);
  const btnPasteTambah = $('#btnPasteTambah');
  if (btnPasteTambah) btnPasteTambah.addEventListener('click', () => {
    const tr = tambahBarisPaste();
    const inp = tr && tr.querySelector('input[data-paste="nama"]');
    if (inp) inp.focus();
  });
  const selPasteSem = $('#pasteSemester');
  if (selPasteSem) selPasteSem.addEventListener('change', renderPasteGrid);
  const selPasteKelas = $('#pasteKelas');
  if (selPasteKelas) selPasteKelas.addEventListener('change', renderPasteGrid);
  $('#btnApplyIdentitas').addEventListener('click', applyIdentitas);

  // tanda tangan & stempel (gambar) — kepala sekolah & stempel berlaku untuk semua tahun
  [['#fileTtdKepala', 'ttdKepala'], ['#fileStempel', 'stempel']].forEach(([sel, key]) => {
    const el = $(sel);
    if (el) el.addEventListener('change', e => readImage(e, key, () => renderTtdGambar()));
  });
  // TTD guru: disimpan per tahun pelajaran (atau satu untuk semua tahun)
  const fileGuru = $('#fileTtdGuru');
  if (fileGuru) {
    fileGuru.addEventListener('change', e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 2.5 * 1024 * 1024) { toast('Ukuran gambar maksimal 2,5 MB.', 'err'); return; }
      const th = ttdGuruTahunAktif();
      const fr = new FileReader();
      fr.onload = () => {
        if (th) {
          DB.school.ttdGuruTahun = DB.school.ttdGuruTahun || {};
          DB.school.ttdGuruTahun[th] = Object.assign({}, DB.school.ttdGuruTahun[th], {
            src: fr.result,
            size: (DB.school.ttdGuruTahun[th] || {}).size || DB.school.ttdGuruSize || 16,
          });
        } else {
          DB.school.ttdGuru = fr.result;
        }
        save(); renderTtdGambar(); renderPreview();
      };
      fr.readAsDataURL(f);
      e.target.value = '';
    });
  }
  const selGuruTahun = $('#ttdGuruTahun');
  if (selGuruTahun) selGuruTahun.addEventListener('change', () => { renderTtdGambar(); });
  // klik kotak tempat kosong / gambar untuk unggah atau ganti
  [['#prevTtdKepala', '#fileTtdKepala'], ['#prevTtdGuru', '#fileTtdGuru'], ['#prevStempel', '#fileStempel']].forEach(([prevSel, fileSel]) => {
    const prev = $(prevSel);
    if (prev) prev.addEventListener('click', () => { const f = $(fileSel); if (f) f.click(); });
  });
  [['#btnHapusTtdKepala', 'ttdKepala'], ['#btnHapusStempel', 'stempel']].forEach(([sel, key]) => {
    const el = $(sel);
    if (el) el.addEventListener('click', () => {
      DB.school[key] = '';
      save(); renderTtdGambar(); renderPreview();
    });
  });
  const hapusGuru = $('#btnHapusTtdGuru');
  if (hapusGuru) {
    hapusGuru.addEventListener('click', () => {
      const th = ttdGuruTahunAktif();
      if (th && DB.school.ttdGuruTahun) delete DB.school.ttdGuruTahun[th];
      else DB.school.ttdGuru = '';
      save(); renderTtdGambar(); renderPreview();
    });
  }
  [['#ttdKepalaSize', 'ttdKepalaSize'], ['#stempelSize', 'stempelSize']].forEach(([sel, key]) => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener('input', e => {
      DB.school[key] = Number(e.target.value);
      const out = $('#' + key + 'Out');
      if (out) out.textContent = e.target.value + ' mm';
      save(); schedulePreview();
    });
  });
  const sliderGuru = $('#ttdGuruSize');
  if (sliderGuru) {
    sliderGuru.addEventListener('input', e => {
      const th = ttdGuruTahunAktif();
      const v = Number(e.target.value);
      if (th) {
        DB.school.ttdGuruTahun = DB.school.ttdGuruTahun || {};
        DB.school.ttdGuruTahun[th] = Object.assign({}, DB.school.ttdGuruTahun[th], { size: v });
      } else {
        DB.school.ttdGuruSize = v;
      }
      const out = $('#ttdGuruSizeOut');
      if (out) out.textContent = v + ' mm';
      save(); schedulePreview();
    });
  }

  // desain
  $('#fileLogo').addEventListener('change', e => readImage(e, 'logo', () => renderDesain()));
  $('#fileWm').addEventListener('change', e => readImage(e, 'watermark', () => renderDesain()));
  $('#btnHapusLogo').addEventListener('click', () => { DB.school.logo = ''; save(); renderDesain(); renderPreview(); });
  $('#btnHapusWm').addEventListener('click', () => { DB.school.watermark = ''; save(); renderDesain(); renderPreview(); });

  $('#logoTinggi').addEventListener('input', e => {
    DB.school.logoTinggi = Number(e.target.value);
    $('#logoTinggiOut').textContent = e.target.value + ' mm';
    save(); applyLogoSize(); renderPreview();
  });
  $('#logoSampul').addEventListener('input', e => {
    DB.school.logoSampul = Number(e.target.value);
    $('#logoSampulOut').textContent = e.target.value + ' mm';
    save(); applyLogoSize(); renderPreview();
  });
  $('#wmSize').addEventListener('input', e => {
    DB.school.watermarkSize = Number(e.target.value);
    $('#wmSizeOut').textContent = e.target.value + ' mm';
    save(); schedulePreview();
  });
  $('#wmOpacity').addEventListener('input', e => {
    DB.school.watermarkOpacity = Number(e.target.value);
    $('#wmOpacityOut').textContent = e.target.value + '%';
    save(); schedulePreview();
  });

  // foto siswa
  document.addEventListener('change', e => {
    if (e.target.id === 'fileFoto') {
      const s = activeSiswa();
      readImage(e, null, dataUrl => {
        s.foto = dataUrl;
        save(); renderSiswaForm(); renderPreview();
      });
    }
  });
  document.addEventListener('click', e => {
    if (e.target.id === 'btnHapusFoto') {
      const s = activeSiswa(); s.foto = '';
      save(); renderSiswaForm(); renderPreview();
    }
  });

  // cetak
  $('#btnPrint').addEventListener('click', doPrint);
  $('#btnPrintBar').addEventListener('click', doPrintPreview);
  $('#printScope').addEventListener('change', syncPrintControls);
  $('#printSemester').addEventListener('change', syncPrintControls);
  $('#printCover').addEventListener('change', updatePrintInfo);
  $('#printBagian').addEventListener('change', updatePrintInfo);
  $('#printKelas').addEventListener('change', updatePrintInfo);
  $('#printSiswaCari').addEventListener('input', renderSiswaCetak);
  $('#printSiswaList').addEventListener('change', e => {
    const cb = e.target.closest('input[type="checkbox"]');
    if (!cb) return;
    const set = pilihanSiswaCetak();
    if (cb.checked) set.add(cb.value); else set.delete(cb.value);
    renderSiswaCetak();
    updatePrintInfo();
  });
  $('#printSemesterList').addEventListener('change', e => {
    const cb = e.target.closest('input[type="checkbox"]');
    if (!cb) return;
    const set = pilihanSemesterCetak();
    if (cb.checked) set.add(cb.value); else set.delete(cb.value);
    updatePrintInfo();
  });
  const tglList = $('#tglList');
  if (tglList) tglList.addEventListener('click', e => {
    const b = e.target.closest('[data-tgl-lihat]');
    if (b) bukaSemester(b.dataset.tglLihat);
  });
  const recPick = $('#recPick');
  if (recPick) recPick.addEventListener('click', e => {
    if (e.target.closest('[data-hapus-smt]')) return;
    const b = e.target.closest('[data-buka]');
    if (b) openSemester(b.dataset.buka);
  });
  $('#btnSiswaSemua').addEventListener('click', () => {
    const set = pilihanSiswaCetak();
    $$('#printSiswaList input[type="checkbox"]').forEach(cb => { set.add(cb.value); cb.checked = true; });
    renderSiswaCetak();
    updatePrintInfo();
  });
  $('#btnSiswaKosong').addEventListener('click', () => {
    pilihanSiswaCetak().clear();
    renderSiswaCetak();
    updatePrintInfo();
  });

  // rekap & riwayat
  ['#rekapTahun', '#rekapSemester', '#rekapKelas'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('change', renderRekap);
  });
  const btnCsv = $('#btnRekapCsv');
  if (btnCsv) btnCsv.addEventListener('click', unduhRekapCsv);
  const btnRiwayat = $('#btnRiwayat');
  if (btnRiwayat) btnRiwayat.addEventListener('click', bukaRiwayat);
  const btnKosongkan = $('#btnKosongkan');
  if (btnKosongkan) btnKosongkan.addEventListener('click', kosongkanSemuaData);

  // cadangan
  const btnBackupEl = $('#btnBackup');
  if (btnBackupEl) btnBackupEl.addEventListener('click', () => unduhCadanganLengkap());
  const btnUji = $('#btnUjiHapusServer');
  if (btnUji) btnUji.addEventListener('click', ujiDanHapusServer);
  $('#fileRestore').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const mentah = JSON.parse(fr.result);
        const d = validasiCadangan(mentah.data || mentah);
        if (!d.school || !Array.isArray(d.students)) throw new Error('format');
        DB = d;
        DB.school = Object.assign({}, DEFAULT_SCHOOL, DB.school);
        ui.sid = DB.students[0] ? DB.students[0].id : null;
        save(); renderAll();
        toast('Cadangan dimuat: ' + DB.students.length + ' siswa.', 'ok');
      } catch (err) { toast('File cadangan tidak dikenali.', 'err'); }
    };
    fr.readAsText(f);
    e.target.value = '';
  });

  window.addEventListener('resize', () => { zoomStage(); });
}

function readImage(ev, key, done) {
  const f = ev.target.files && ev.target.files[0];
  if (!f) return;
  if (f.size > 2.5 * 1024 * 1024) { toast('Ukuran gambar maksimal 2,5 MB.', 'err'); return; }
  const fr = new FileReader();
  fr.onload = () => {
    if (key) { DB.school[key] = fr.result; save(); renderPreview(); }
    done(fr.result);
  };
  fr.readAsDataURL(f);
  ev.target.value = '';
}

/* ---------------- start ---------------- */
function applyPaketApp() {
  if (!PAKET_APP) return;
  document.title = 'Rapor Digital — ' + PAKET_LABEL[PAKET_APP];
  const b = $('#brandPaket');
  if (b) b.textContent = 'PKBM • ' + PAKET_LABEL[PAKET_APP];
}

const TTD_ITEMS = [
  ['ttdKepala', 'ttdKepalaSize', 'prevTtdKepala', 16, 'Foto TTD', 'Kepala sekolah'],
  ['ttdGuru', 'ttdGuruSize', 'prevTtdGuru', 16, 'Foto TTD', 'Guru / wali kelas'],
  ['stempel', 'stempelSize', 'prevStempel', 32, 'Foto Stempel', 'Sekolah'],
];

/* TTD guru bisa berbeda tiap tahun pelajaran */
function tahunGuruTersedia() {
  const out = [];
  DB.students.forEach(s => recList(s).forEach(k => {
    const th = String(k).split('|')[0];
    if (th && out.indexOf(th) < 0) out.push(th);
  }));
  return out.sort();
}

function ttdGuruTahunAktif() {
  const sel = $('#ttdGuruTahun');
  return sel ? String(sel.value || '') : '';
}

function ttdGuruInfo(tahun) {
  const peta = DB.school.ttdGuruTahun || {};
  const isi = tahun ? (peta[tahun] || null) : null;
  return {
    src: isi ? (isi.src || '') : (DB.school.ttdGuru || ''),
    size: (isi && isi.size) || DB.school.ttdGuruSize || 16,
  };
}

function isiPilihanTahunGuru(sel) {
  if (!sel) return;
  const lama = sel.value;
  const daftar = tahunGuruTersedia();
  const aktif = (activeRec() || {}).tahun;
  if (aktif && daftar.indexOf(aktif) < 0) daftar.push(aktif);
  sel.innerHTML = '<option value="">Semua tahun (satu TTD untuk semua)</option>' +
    daftar.sort().map(th => '<option value="' + esc(th) + '"' +
      ((lama || '') === th ? ' selected' : '') + '>' + esc(th) + (DB.school.ttdGuruTahun && DB.school.ttdGuruTahun[th] ? ' ✓' : '') + '</option>').join('');
  if (lama === undefined || lama === null) sel.value = '';
}

function renderTtdGambar() {
  const selTahun = $('#ttdGuruTahun');
  if (selTahun) isiPilihanTahunGuru(selTahun);
  TTD_ITEMS.forEach(([key, sizeKey, prevId, bawaan, label, sub]) => {
    const info = key === 'ttdGuru' ? ttdGuruInfo(ttdGuruTahunAktif()) : { src: DB.school[key], size: DB.school[sizeKey] };
    const prev = $('#' + prevId);
    if (prev) {
      prev.innerHTML = info.src
        ? '<img src="' + esc(info.src) + '" alt="">'
        : '<span class="ttd-ph"><b>' + label + '</b><small>' + sub + '</small><small class="ttd-ph-plus">+ unggah</small></span>';
    }
    const slider = $('#' + sizeKey);
    if (slider) {
      slider.value = info.size || bawaan;
      const out = $('#' + sizeKey + 'Out');
      if (out) out.textContent = slider.value + ' mm';
    }
  });
}

function bukaSub(nama) {
  ui.sub = nama || '';
  const menu = $('#submenuSekolah');
  if (menu) menu.hidden = !!nama;
  $$('.subview').forEach(v => { v.hidden = v.dataset.sub !== ui.sub; });
  const pane = document.querySelector('.pane[data-pane="sekolah"]');
  if (pane) pane.scrollTop = 0;
  const main = document.querySelector('.main');
  if (main) main.scrollTop = 0;
}

function normalisasiTingkatan() {
  let ubah = false;
  DB.students.forEach(s => Object.keys(s.records || {}).forEach(k => {
    const r = s.records[k];
    if (!r || r.tingkatanManual) return;
    const dariKelas = tingkatanDariKelas(r.kelas);
    if (!dariKelas) return;
    if (String(r.tingkatan || '') !== dariKelas) { r.tingkatan = dariKelas; ubah = true; }
  }));
  if (ubah) save();
}

function renderAll() {
  applyPaketApp();
  if (!ui.sid && DB.students[0]) ui.sid = DB.students[0].id;
  normalisasiTingkatan();
  DB.students.forEach(s => ensureRecord(s));
  renderSchoolForm();
  renderSiswaList();
  renderSiswaForm();
  renderRecForm();
  renderNilaiEditor();
  renderCapaianUmum();
  renderPasteGrid();
  renderEkskulForm();
  renderEkskulUmum();
  renderAbsensiGrid();
  renderDesain();
  renderTtdGambar();
  renderTanggalCetak();
  renderPreview();
  applyLogoSize();
  renderRekap();
}

(async function mulaiAplikasi() {
  if (!DB_BRANCH) {
    document.body.innerHTML = '<div style="max-width:560px;margin:40px auto;padding:24px;background:#fff;border-radius:14px;font-family:system-ui">Silakan masuk dulu di halaman depan.<br><br><a href="index.html">Ke halaman masuk</a></div>';
    return;
  }
  initEvents();
  await muatDariServer();
  renderAll();
  const statusEl = document.createElement('div');
  statusEl.className = 'mini';
  statusEl.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:40;pointer-events:none;background:rgba(11,34,71,.82);color:#dbeafe;padding:4px 10px;border-radius:999px;font-size:11px;line-height:1.35;max-width:min(92vw,520px)';
  statusEl.id = 'statusServer';
  statusEl.textContent = 'Server Gannos Indopasifik · Paket ' + PAKET_APP;
  document.body.appendChild(statusEl);
})();
