/* Gannos AI pintar — bagian 4: jawaban dasar saat otak AI tidak tersedia */
(function () {
  'use strict';
  try {
    function KF() { return 'Faisal Farid (pembuat sistem dan robot ini)'; }
    function namaSekarang() { try { return window.GN_NAMA ? window.GN_NAMA() : ''; } catch (e) { return ''; } }
    function setNama(v) { try { if (window.GN_SET_NAMA) window.GN_SET_NAMA(v); } catch (e) {} }
    function normal(t) {
      var s = String(t || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      var g = { gmn: 'gimana', gmna: 'gimana', knp: 'kenapa', napa: 'kenapa', sy: 'saya', yg: 'yang', dgn: 'dengan', blm: 'belum', blom: 'belum', sdh: 'sudah', udh: 'sudah', ga: 'tidak', gak: 'tidak', nggak: 'tidak', gk: 'tidak', eror: 'error', raport: 'rapor', exel: 'excel', uplod: 'upload', ngunggah: 'unggah', nyimpen: 'simpan', simpen: 'simpan', kehapus: 'terhapus', ilang: 'hilang', gabisa: 'tidak bisa', dapet: 'dapat', diklik: 'klik', ekstrakurikuler: 'ekskul' };
      return s.split(' ').map(function (w) { return g[w] || w; }).join(' ');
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
        return 'Aku dibuat oleh Faisal Farid, pembuat sistem rapor ini sekaligus pembuat robot Gannos AI.';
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
