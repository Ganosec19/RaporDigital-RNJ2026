/* Gannos AI pintar — bagian 4: jawaban dasar saat otak AI tidak tersedia */
(function () {
  'use strict';
  try {
    function KF() {
      var k = '';
      try { k = String(window.GN_KONTAK_FAISAL || '').trim(); } catch (e) {}
      return 'Faisal Farid (pembuat sistem dan robot ini' + (k ? ', WhatsApp ' + k : '') + ')';
    }
    function namaSekarang() { try { return window.GN_NAMA ? window.GN_NAMA() : ''; } catch (e) { return ''; } }
    function setNama(v) { try { if (window.GN_SET_NAMA) window.GN_SET_NAMA(v); } catch (e) {} }
    function kontakFaisal() { try { return String(window.GN_KONTAK_FAISAL || '').trim(); } catch (e) { return ''; } }
    function normal(t) {
      var s = String(t || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      var g = { gmn: 'gimana', gmna: 'gimana', knp: 'kenapa', napa: 'kenapa', sy: 'saya', yg: 'yang', dgn: 'dengan', blm: 'belum', blom: 'belum', sdh: 'sudah', udh: 'sudah', ga: 'tidak', gak: 'tidak', nggak: 'tidak', gk: 'tidak', eror: 'error', raport: 'rapor', exel: 'excel', uplod: 'upload', ngunggah: 'unggah', nyimpen: 'simpan', simpen: 'simpan', kehapus: 'terhapus', ilang: 'hilang', gabisa: 'tidak bisa', dapet: 'dapat', diklik: 'klik', ekstrakurikuler: 'ekskul' };
      return s.split(' ').map(function (w) { return g[w] || w; }).join(' ');
    }

    function panduanLokal(n) {
      if (/\b(hubungi|menghubungi|kontak|wa|whatsapp|telepon|telpon|telp|nomor|ketemu|bertemu|chat)\b/.test(n) && /\b(faisal|pak|bapak|pembuat|admin|pengelola|guru)\b/.test(n) || /\b(cara|gimana|bagaimana)\b/.test(n) && /\b(hubungi|menghubungi|kontak)\b/.test(n)) {
        var k = kontakFaisal();
        return 'Untuk menghubungi Pak Faisal Farid (pembuat sistem dan robot ini):\n' +
          (k ? '1. WhatsApp: ' + k + '\n' : '1. Aku tidak menyimpan nomor pribadi beliau. Minta nomornya lewat admin atau kepala sekolah PKBM RNJ, atau lewat grup WhatsApp guru.\n') +
          '2. Ceritakan kendalanya dan sebutkan sekolah serta paketnya.\n' +
          '3. Supaya laporannya rapi, tekan tombol "Ringkas keluhan untuk Faisal" di bawah kotak obrolan ini. Ringkasan bisa langsung disalin lalu dikirim ke beliau.\n' +
          '4. Sertakan foto layar bila ada pesan aneh di layar. Jangan hapus data dulu.';
      }
      if (/\b(ringkas|ringkasan|lapor|laporkan|keluhan)\b/.test(n))
        return 'Kalau mau melaporkan keluhan ke Faisal Farid, tekan tombol "Ringkas keluhan untuk Faisal" di bawah kotak obrolan ini. Aku akan merangkum keluhan dan data yang relevan, lalu Ibu tinggal menyalin dan mengirimnya ke Faisal Farid.';
      if (/\b(login|masuk|sandi|password|kata sandi|lupa)\b/.test(n))
        return 'Untuk masuk: buka halaman depan, pilih cabang dan paket (A, B, C IPA, C IPS), lalu isi nama pengguna dan kata sandi. Sesi login habis setelah 12 jam, jadi coba login ulang. Untuk lupa atau ganti kata sandi, hubungi Faisal Farid.';
      if (/\b(identitas sekolah|nama sekolah|npsn|alamat sekolah|kepala sekolah|wali kelas|tanda tangan|ttd|stempel|penanda tangan)\b/.test(n))
        return 'Buka menu 1 "Sekolah & Tanda Tangan". Ada 3 bagian:\n1. Isi Identitas Sekolah: nama sekolah, NPSN, alamat untuk cover, alamat singkat untuk header, kode pos, website, email, telepon.\n2. Penanda Tangan: nama kepala sekolah, NIP, nama wali kelas, NIP, dan wali kelas per tahun pelajaran.\n3. Foto Tanda Tangan & Stempel: unggah TTD kepala sekolah (berlaku semua tahun), TTD guru per tahun pelajaran, dan stempel.\nKlik Simpan setelah mengisi.';
      if (/\b(data siswa|tambah siswa|tempel identitas|nisn|nipd|no rapor|nomor rapor|siswa baru)\b/.test(n))
        return 'Buka menu 2 "Data Siswa". Ada tabel yang bisa langsung diketik, tombol "+ Tambah Siswa", "Unggah Excel siswa", "Tempel dari Excel" (kolom No, NIPD, NISN, Nama, Kelas, L/P), dan "Tempel identitas siswa". Klik satu baris untuk mengisi data lengkap di bawah: tempat/tanggal lahir, agama, alamat, orang tua, wali, foto.\nNo Rapor boleh berbeda dari nomor baris. Sampul rapor mencetak No Rapor, bukan nomor baris.';
      if (/\b(draft|excel|xlsx|nilai 6 semester|daftar nilai|capaian|kkm|tahun awal|tahun pelajaran draf|tahun ajaran)\b/.test(n))
        return 'Pakai menu 4 "Nilai — Otomatis Excel":\n1. Pilih jumlah semester, lalu klik "Unduh Draft Excel (.xlsx)".\n2. Isi di Excel: tab Data Siswa = pusat data; tab Nilai 6 Semester = satu baris per siswa, kolom 1-6 (tahun dan kelas naik otomatis); Daftar Nilai; Capaian; KKM. Jangan ganti judul kolom.\n3. Tahun awal diatur di kotak "Tahun Pelajaran draf".\n4. Simpan berkas, lalu klik "Unggah kembali Excel" dan tunggu kotak "Sistem sedang membuat ID siswa dengan aman...".\n5. Periksa pratinjau di kanan.';
      if (/\b(logo|watermark)\b/.test(n))
        return 'Buka menu 5 "Logo & Watermark". Unggah logo sekolah, lalu atur "Tinggi logo" dan "Ukuran logo di sampul". Unggah watermark, lalu atur ukuran dan kepektannya (opacity). Perubahan langsung tampil di pratinjau.';
      if (/\b(cetak|pdf|print|cover|tanggal pembagian|kertas|margin|a4)\b/.test(n))
        return 'Buka menu 6 "Cetak / Simpan PDF":\n1. Pilih siswa yang dicetak (sedang dibuka, pilih beberapa, satu kelas, atau semua siswa).\n2. Pilih semester yang dicetak (aktif, pilih beberapa, atau semua semester).\n3. Pilih Cover / sampul (sekali di awal lebih rapi).\n4. Atur tanggal pembagian: klik "Ubah" pada baris semester, lalu isi "Tempat & tanggal rapor".\n5. Centang bagian yang dicetak, lalu klik "Cetak / Simpan sebagai PDF".\nDi jendela cetak pilih Tujuan: Save as PDF, kertas A4, margin None/Default, skala 100%.';
      if (/\b(rekap|peringkat|ranking|rangking|csv)\b/.test(n))
        return 'Buka menu 7 "Rekap & Peringkat". Pilih Tahun Pelajaran, Semester, dan Kelas. Tabel menampilkan nilai dan peringkat per kelas dari rata-rata nilai yang sudah terisi. Untuk menyimpan, klik "Unduh rekap (.csv)".';
      if (/\b(cadangan|backup|pulihkan|restore|json)\b/.test(n))
        return 'Untuk menyimpan salinan data, klik "Unduh cadangan lengkap (.json)" di menu samping kiri dan simpan berkasnya di tempat aman. Untuk memulihkan, klik "Muat cadangan" lalu pilih berkas .json itu. Jangan gunakan "Kosongkan semua data"; itu hanya untuk admin dan menghapus data cabang.';
      if (/\b(pratinjau|preview)\b/.test(n))
        return 'Pratinjau ada di sebelah kanan. Pilih siswa dan semester lewat dua kotak di atas pratinjau. Tombol "Cetak / PDF" ada di kanan atas pratinjau.';
      return '';
    }

    function jawabLokal(teks) {
      var asli = String(teks || '').trim(), n = window.GN_NORMAL(asli), nm = namaSekarang(), panggil = nm ? ' ' + nm : '';
      var GI = window.GN_INFO || {}, info = GI.ringkas ? GI.ringkas() : '', pak = GI.paket ? GI.paket() : '', pakTeks = pak ? ' (sekarang: ' + pak + ')' : '';
      if (!n) return 'Silakan ketik pesanmu, aku siap mendengarkan. 🙂';
      if (/\b(hapus|bersihkan|kosongkan|reset|clear|mulai ulang)\b/.test(n) && /\b(chat|obrolan|percakapan|riwayat|pesan)\b/.test(n))
        return 'Kalau mau menghapus obrolan, tekan tombol "Hapus chat" di bagian atas jendela obrolan ini ya.';
      if (/\b(hapus|ubah|edit|ganti|simpan|kosongkan|perbaiki|betulkan)\b/.test(n) && /\b(data|nilai|siswa|rapor|semester|kkm)\b/.test(n) && !/\b(cara|gimana|bagaimana|kenapa|mengapa|apakah|bisakah|tolong cek|periksa)\b/.test(n))
        return 'Maaf, aku hanya boleh memberi saran. Aku tidak bisa mengubah atau menghapus data tanpa izin Ibu. Perubahan data dilakukan admin atau guru lewat menu Data Siswa, atau unduh draft, perbaiki, lalu unggah ulang. Ceritakan kendalanya, nanti aku bantu telusuri.';
      var perluAnalisis = /\b(cek|periksa|analisis|telusuri|salah|keliru|tidak cocok|tidak sesuai|tidak sama|beda|berbeda|kembar|ganda|dobel|nomor|urutan|muncul|ketuker|tertukar|no rapor|nomor rapor|tidak muncul|hilang|kosong|malah|seharusnya|harusnya)\b/.test(n);
      if (perluAnalisis && typeof window.GN_ANALISIS === 'function') {
        var hasilAnalisis = '';
        try { hasilAnalisis = window.GN_ANALISIS(asli) || ''; } catch (e) { hasilAnalisis = ''; }
        if (hasilAnalisis)
          return 'Hasil analisis data yang tersimpan di halaman ini:\n' + hasilAnalisis + '\n\nAku hanya bisa menganalisis dan memberi saran, tidak mengubah data. Untuk perbaikan data atau sistem, sampaikan temuan ini ke ' + KF() + ' (sertakan nama siswa dan tangkapan layar).';
      }
      var panduan = panduanLokal(n);
      if (panduan) return panduan;
      if (!nm && n.split(' ').length <= 4 && asli.length <= 32 && !/\b(halo|hai|hi|pagi|siang|sore|malam|error|gagal|upload|nilai|siswa|rapor|data|excel|cara|tidak bisa|login|sandi)\b/.test(n) && !/\b(halo|hallo|hai|hi|hello|pagi|siang|sore|malam)\b/.test(n)) {
        var baru = asli.replace(/\s+/g, ' ').trim().slice(0, 30);
        baru = baru.charAt(0).toUpperCase() + baru.slice(1);
        setNama(baru);
        return 'Salam kenal, ' + baru + '! 😊 Ada keluhan atau pertanyaan soal rapor? Ceritakan saja, aku bantu telusuri.';
      }
      if (/\b(halo|hallo|hai|hi|hello|pagi|siang|sore|malam|assalamualaikum|salam)\b/.test(n) && n.split(' ').length <= 4)
        return nm ? 'Halo' + panggil + '! 😊 Ada yang bisa aku bantu soal rapor?' : 'Halo! 😊 Aku Gannos AI. Nama kamu siapa? Ada keluhan atau pertanyaan soal rapor?';
      if (/\b(terima kasih|terimakasih|makasih|thanks|thank you|trims)\b/.test(n) && n.split(' ').length <= 6)
        return 'Sama-sama' + panggil + '! 😊 Kalau ada keluhan lain, tulis saja di sini.';
      if (/\b(kamu siapa|siapa kamu|kamu bisa apa|bisa bantu apa|gannos)\b/.test(n))
        return 'Aku Gannos AI, robot pintar pendamping sistem rapor. Aku mendengarkan keluhan, bertanya seperlunya, lalu memberi langkah perbaikan. Aku hanya memberi saran dan tidak mengubah data tanpa izin Ibu. Kalau ada masalah serius, aku arahkan ke ' + KF() + '.';
      if (/\b(siapa pembuat|yang buat kamu|dibuat oleh|pencipta|faisal)\b/.test(n))
        return 'Aku dibuat oleh Faisal Farid, pembuat sistem rapor ini sekaligus pembuat robot Gannos AI.' + (kontakFaisal() ? ' WhatsApp beliau: ' + kontakFaisal() + '.' : '');
      if (/\b(failed to fetch|gagal simpan|tidak bisa simpan|tidak tersimpan|data hilang|tidak muncul lagi|koneksi|internet|server)\b/.test(n))
        return 'Pesan "Failed to fetch" atau data tidak tersimpan biasanya karena internet HP putus sesaat, bukan data rusak. Coba:\n1. Pastikan internet tersambung.\n2. Muat ulang halaman, lalu cek lagi datanya.\n3. Pastikan masuk dengan akun cabang yang sama.\n4. Kalau menyimpan, tekan Simpan sekali saja dan tunggu tanda berhasil.\n' + (info ? info + '\n' : '') + 'Kalau masih hilang, jangan diulang terus. Sampaikan buktinya ke ' + KF() + '.';
      if (/\b(excel|upload|unggah|draft|xlsx|xls)\b/.test(n))
        return 'Untuk unggah Excel:\n1. Unduh dulu draft dari sistem.\n2. Isi tanpa mengganti judul kolom "Nama".\n3. Pastikan draft sesuai halaman paket' + pakTeks + '.\n4. File harus .xlsx atau .xls dan tidak rusak.\n5. Saat diunggah, muncul kotak "Sistem sedang membuat ID siswa dengan aman…". Tunggu sampai selesai.\nSiswa bernama sama dibedakan otomatis lewat No Rapor. Kalau masih gagal, sebutkan pesan yang muncul di layar.';
      if (/\b(nilai|kkm|rekap|peringkat|rata rata)\b/.test(n) && !/\b(cetak|rapor)\b/.test(n))
        return 'Nilai bisa diisi manual di menu Nilai (pilih siswa dan semester, ketik angka 0–100), atau lewat Excel. Setelah mengisi, tekan Simpan. Kalau nilai terasa kosong, buka menu Periksa: merah berarti wajib belum lengkap, kuning berarti perlu dilengkapi, hijau berarti aman. Rekap dan peringkat ada di menu Rekap & Peringkat.';
      if (/\b(siswa|nisn|nipd|nama siswa)\b/.test(n))
        return 'Data siswa ada di tab "Data Siswa". Jangan ganti judul kolom "Nama". Lengkapi NISN atau NIPD bila ada, lalu tekan Simpan. Kalau siswa tidak muncul, cek tab Data Siswa sudah berisi nama, paket sudah sesuai' + pakTeks + ', dan sudah menekan Simpan. ' + (info ? info : '');
      if (/\b(cetak|pdf|print|kertas)\b/.test(n))
        return 'Buka menu "Cetak / Simpan PDF", lalu tekan tombol cetak. Pilih "Simpan sebagai PDF" bila ingin menyimpan file. Robot ini otomatis disembunyikan saat mencetak.';
      if (/\b(periksa|merah|kuning|hijau)\b/.test(n))
        return 'Di menu Periksa: merah = wajib belum lengkap, misalnya nilai kosong; kuning = perlu dilengkapi, misalnya izin/sakit/alpa atau ekskul; hijau = aman. Warna hanya pengingat, bukan error. ' + (info ? info : '');
      if (/\b(login|masuk|sandi|password|lupa)\b/.test(n))
        return 'Untuk masuk, pilih cabang yang benar lalu isi nama pengguna dan kata sandi. Sesi login habis setelah 12 jam, jadi coba login ulang. Untuk lupa atau ganti kata sandi, hubungi ' + KF() + '.';
      if (/\b(cadangan|backup|json|kosongkan semua)\b/.test(n))
        return 'Untuk cadangan, buka "Unduh cadangan lengkap (.json)" dan simpan file di tempat aman. Jangan gunakan "Kosongkan semua data"; itu hanya untuk admin dan menghapus data cabang. ' + (info ? info : '');
      if (/\b(bingung|panik|kesal|sedih|capek|kecewa|takut)\b/.test(n))
        return 'Aku mengerti' + (nm ? ', ' + nm : '') + '. Pelan-pelan saja. Ceritakan bagian mana yang bermasalah, nanti aku bantu telusuri langkahnya. 😊';
      if (/\b(cara|bagaimana|gimana|mulai|langkah|urutan|alur)\b/.test(n))
        return 'Alurnya begini:\n1. Pilih paket rapor.\n2. Isi Identitas & Tanda Tangan.\n3. Isi Data Siswa.\n4. Isi Nilai (manual atau unggah Excel).\n5. Atur Logo & Watermark.\n6. Periksa, lalu Cetak / Simpan PDF.\nTekan Simpan di setiap langkah sebelum pindah.';
      return 'Baik' + panggil + ', aku bantu telusuri. Boleh jelaskan 3 hal ini?\n1. Bagian mana yang bermasalah: Data Siswa, Nilai, unggah Excel, atau cetak?\n2. Pesan apa yang muncul di layar?\n3. Sekolah/paket apa yang dibuka' + (pak ? ' (sekarang: ' + pak + ')' : '') + '?\n' + (info ? '\n' + info : '') + '\nJangan hapus data dulu. Kalau masalahnya berat, sampaikan bukti ke ' + KF() + '.';
    }

    window.GN_NORMAL = normal;
    window.GN_JAWAB = jawabLokal;
  } catch (e) {}
})();
